require('dotenv').config();
const app=require('../Backend/src/app')

app.listen(5000,()=>{
    console.log(`server is running on port 5000`);
})