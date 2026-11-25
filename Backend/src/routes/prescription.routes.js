
const express = require("express");

const router = express.Router();

const upload = require("../middleware/multer.middleware");

const {uploadPrescription,deletePrescription,getPrescriptions,analyzePrescription,getPrescriptionById,getMedicinesById,updateMedicine,deleteMedicine,getPrescriptionHistory} = require("../controllers/prescription.controllers");

const {verifyJWT} = require("../middleware/auth.middleware");

router.post(
    "/upload",
    verifyJWT,
    upload.single("prescription"),
    uploadPrescription
);

router.get('/',verifyJWT,getPrescriptions);
router.delete('/:id',verifyJWT,deletePrescription);

router.post(
    '/:id/analyze',
    verifyJWT,
    analyzePrescription
);

router.get("/:id/medicines", verifyJWT, getMedicinesById);
router.patch(
    "/:id/medicines/:medicineId",
    verifyJWT,
    updateMedicine
);
router.delete('/:id/medicines/:medicineId',
    verifyJWT,
    deleteMedicine
)
router.get('/history',verifyJWT,getPrescriptionHistory)

router.get('/:id', verifyJWT, getPrescriptionById);

module.exports = router;
