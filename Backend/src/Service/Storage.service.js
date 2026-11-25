const ImageKit=require('@imagekit/nodejs');

const imageKit=new ImageKit({
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
    urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT
})

async function uploadImage(buffer){
    const response=await imageKit.files.upload({
        file:buffer.toString('base64'),
        fileName:"image.png"
    })
    return response;
}
async function deleteImage(fileId) {
    return await imageKit.files.delete(fileId);
}

module.exports={uploadImage,deleteImage}