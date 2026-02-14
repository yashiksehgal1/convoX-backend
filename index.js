import express from 'express'
import cluster from 'cluster'
import os from 'os'
import http, { METHODS } from 'http'
import { config } from 'dotenv'
import path from 'path'
import { connectDb } from './config/db.js'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import { UserRouter } from './Router/UserRouter.js'
import rateLimit from 'express-rate-limit'

config({
    path: path.resolve(process.cwd(), 'config/.env'),
    quiet: true
})

const app = express()

app.use(express.json())
app.use(cors({
    origin: 'http://localhost:5173',
    methods: ['GET', 'PUT', 'POST', 'DELETE'],
    credentials: true
}))
app.use(cookieParser())

const limiter = rateLimit({
    windowMs: 5*60*1000, //1 minute
    max: 100,
    skip: (req) => req.ip === '127.0.0.1',
    message: `You have exceeded the limit for requests per minute. Please try after some time.`,
    legacyHeaders: false
})

app.use(limiter)



//Routing

app.use('/api/v1', UserRouter)








/* Clustering Code below */
const server = http.createServer(app)
const totalCPUs = os.cpus().length
const PORT = process.env.PORT
if(cluster.isPrimary){
    console.log(`Primary Cluster is working with ID: ${process.pid}`);

    for(let i = 1; i<=totalCPUs; i++){
        cluster.fork()
    }

}
else{
    
    const startServer = async () => {
        try {
            await connectDb()
            console.log(`Secondary worker is working with ID: ${process.pid}.`);
            server.listen(PORT, () => {
              console.log(`Server is working at PORT ${PORT}.`);
            })
        } catch (error) {
            console.log(`Error while starting Server.`);
        }
    }

    startServer()
}
