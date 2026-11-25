const multer=require('multer')

const storage=multer.memoryStorage();


const fileFilter=(req,file,cb)=>{

    const allowTypes=[
        "image/jpeg",
        "image/png",
        "application/pdf"
    ]

    if(allowTypes.includes(file.mimetype)){
        cb(null,true);
    }else{
        cb(new Error("only JPG, PNG and PDF files are allowed "),false);
    }
}
 const upload=multer({
        storage:storage,
        fileFilter:fileFilter,
        limits:{
            fileSize:5*1024*1024
        }
    })

module.exports=upload;
