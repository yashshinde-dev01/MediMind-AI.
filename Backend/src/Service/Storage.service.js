const ImageKit=require('@imagekit/nodejs');

const imageKit=new ImageKit({
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
    urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT
})

async function uploadImage(buffer) {
    const start = Date.now();

    try {
        console.log("[IMAGEKIT] Upload started");
        console.log("[IMAGEKIT] Buffer size:", buffer.length);

        const response = await imageKit.files.upload({
            file: buffer.toString("base64"),
            fileName: "image.png"
        });

        console.log("[IMAGEKIT] Upload completed");
        console.log("[IMAGEKIT] Time:", Date.now() - start, "ms");

        return response;

    } catch (error) {
        console.error("[IMAGEKIT] Upload failed:", error.message);
        console.error("[IMAGEKIT] Time before failure:", Date.now() - start, "ms");

        throw error;
    }
}
async function deleteImage(fileId) {
    return await imageKit.files.delete(fileId);
}

module.exports={uploadImage,deleteImage}