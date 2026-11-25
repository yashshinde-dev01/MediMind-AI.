const Prescription = require("../models/prescription.models");

const extractTextFromImage = require("../Service/ocr.service");

const { uploadImage, deleteImage } = require("../Service/Storage.service");

const { generatePrescriptionExplanation } = require("../Service/ai.service");

const ApiError = require("../utils/ApiError");

async function uploadPrescription(req, res, next) {
  try {
    if (!req.file) {
      throw new ApiError(400, "image file is required ");
    }
    const imageResponse = await uploadImage(req.file.buffer);

    const extractedText = await extractTextFromImage(req.file.buffer);

    const savedImage = await Prescription.create({
      user: req.user._id,
      imageUrl: imageResponse.url,
      extractedText: extractedText,
      imageKitFileId: imageResponse.fileId,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
    });

    res.status(201).json({
      message: "Prescription uploaded sucessfully",
      savedImage,
    });
  } catch (err) {
    next(err);
  }
}
const getPrescriptions = async (req, res, next) => {
  try {
    const prescriptions = await Prescription.find({
      user: req.user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: prescriptions.length,
      prescriptions,
    });
  } catch (error) {
    next(error);
  }
};

const deletePrescription = async (req, res, next) => {
  try {
    const { id } = req.params;

    const prescription = await Prescription.findOne({
      _id: id,
      user: req.user._id,
    });

    if (!prescription) {
      return res.status(404).json({
        success: false,
        message: "Prescription not found",
      });
    }

    // Delete image from ImageKit
    if (prescription.imageKitFileId) {
      await deleteImage(prescription.imageKitFileId);
    }

    // Delete from MongoDB
    await Prescription.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Prescription deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};


const analyzePrescription = async (req, res, next) => {
    try {
        const { id } = req.params;

        // Find prescription belonging to logged-in user
        const prescription = await Prescription.findOne({
            _id: id,
            user: req.user._id,
        });

        if (!prescription) {
            return res.status(404).json({
                success: false,
                message: "Prescription not found",
            });
        }

        // Check OCR text
        if (!prescription.extractedText ||
            !prescription.extractedText.trim()) {
            return res.status(400).json({
                success: false,
                message: "No OCR text available",
            });
        }

        // Send OCR text to Gemini
        const result = await generatePrescriptionExplanation(
            prescription.extractedText
        );

        // Save explanation separately
        prescription.aiExplanation = {
            summary: result.summary,
            warnings: result.warnings,
            disclaimer: result.disclaimer
        };

        // Save extracted medicines separately
        prescription.medicines = (result.medicines || []).map(medicine => ({
            name: medicine.name,
            dosage: medicine.dosage,
            frequency: medicine.frequency,
            duration: medicine.duration,
            instructions: null,
            evidence: medicine.evidence,
            uncertain: medicine.uncertain,
            isConfirmed: false,
            isTaken: false
        }));

        // Save analysis time
        prescription.analyzedAt = new Date();

        await prescription.save();

        return res.status(200).json({
            success: true,
            message: "Prescription analyzed successfully",
            aiExplanation: prescription.aiExplanation,
            medicines: prescription.medicines
        });

    } catch (error) {
        next(error);
    }
};


const getPrescriptionById = async (req, res, next) => {
    try {
        const { id } = req.params;

        const prescription = await Prescription.findOne({
            _id: id,
            user: req.user._id
        });

        if (!prescription) {
            return res.status(404).json({
                success: false,
                message: "Prescription not found"
            });
        }

        return res.status(200).json({
            success: true,
            prescription
        });

    } catch (error) {
        next(error);
    }
};



const getMedicinesById = async (req, res, next) => {
    try {
        // Get prescription ID from URL
        const { id } = req.params;

        // Find prescription of the logged-in user
        const prescription = await Prescription.findOne({
            _id: id,
            user: req.user._id
        });

        // Check if prescription exists
        if (!prescription) {
            return res.status(404).json({
                success: false,
                message: "Prescription not found"
            });
        }

        // Get medicines from embedded medicines array
        return res.status(200).json({
            success: true,
            count: prescription.medicines.length,
            medicines: prescription.medicines
        });

    } catch (err) {
        next(err);
    }
};


const updateMedicine = async (req, res, next) => {
    try {
        const { id, medicineId } = req.params;

        const {
            name,
            dosage,
            frequency,
            duration,
            instructions,
            isConfirmed
        } = req.body;

        // Find prescription belonging to logged-in user
        const prescription = await Prescription.findOne({
            _id: id,
            user: req.user._id
        });

        if (!prescription) {
            return res.status(404).json({
                success: false,
                message: "Prescription not found"
            });
        }

        // Find medicine inside prescription
        const medicine = prescription.medicines.id(medicineId);

        if (!medicine) {
            return res.status(404).json({
                success: false,
                message: "Medicine not found"
            });
        }

        // Allowed fields to update
        const fields = {
            name,
            dosage,
            frequency,
            duration,
            instructions
        };

        let hasChanges = false;

        for (const [key, value] of Object.entries(fields)) {
            if (value !== undefined) {
                if (typeof value !== "string") {
                    return res.status(400).json({
                        success: false,
                        message: `${key} must be a string`
                    });
                }

                medicine[key] = value;
                hasChanges = true;
            }
        }

        // Validate confirmation value
        if (
            isConfirmed !== undefined &&
            typeof isConfirmed !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "isConfirmed must be a boolean"
            });
        }

        // Edited medicine becomes unconfirmed unless
        // the user explicitly confirms it after verification.
        if (hasChanges && isConfirmed === undefined) {
            medicine.isConfirmed = false;
        }

        if (isConfirmed !== undefined) {
            medicine.isConfirmed = isConfirmed;
        }

        await prescription.save();

        return res.status(200).json({
            success: true,
            message: "Medicine updated successfully",
            medicine
        });

    } catch (error) {
        next(error);
    }
};

const deleteMedicine=async (req,res,next)=>{
   try{
     const {id,medicineId}=req.params;

    const prescription=await Prescription.findOne({
        _id:id,
        user:req.user._id
    })
    if(!prescription){
        return res.status(404).json({
            message:"prescription is not found"
        })
    }

    const medicine=prescription.medicines.id(medicineId);

    if(!medicine){
        return res.status(404).json({
            message:"this medicine is not present"
        })
    }
    
    medicine.deleteOne();

    await prescription.save();

    return res.status(200).json({
        message:'Medicine deleted Sucessfully'
    })
   }catch(err){
    next(err);
   }
}

const getPrescriptionHistory=async (req,res,next)=>{
   try{
     const prescription=await Prescription.find({
        user:req.user._id
    }).select("imageUrl status medicines createdAt analyzedAt")
    .sort({createdAt:-1})

    if(prescription.length===0){
        return res.status(404).json({
            message:"Prescription not found"
        })
    }


    const total=prescription.length

    return res.status(200).json({
        message:"History feacted Succesfully",
        totalPrescription:total,
        prescription:prescription
    })
   }catch(err){
    next(err);
   }
}




module.exports = {
  uploadPrescription,
  getPrescriptions,
  deletePrescription,
  analyzePrescription,
  getPrescriptionById,
  getMedicinesById,
  updateMedicine,
  deleteMedicine,
  getPrescriptionHistory
};
