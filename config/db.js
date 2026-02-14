import mongoose from "mongoose";

export const connectDb = async () => {
    try {
        const response = await mongoose.connect(process.env.MONGO_URI)
        console.log(`MongoDB Connected Successfully. with response Host: ${response.connection.host}`);
    } catch (error) {
        console.log(`Error while connecting MONGODB.`);
        process.exit(1)
    }
}