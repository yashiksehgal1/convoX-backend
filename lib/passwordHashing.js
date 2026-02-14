import bcrypt from 'bcryptjs'

export const hashPassword = async (pass) => {
    const hashed = await bcrypt.hash(pass, 10);
    return hashed;
}


export const comparePasswords = async (userEnteredPass, databasePass) => {
    const result = await bcrypt.compare(userEnteredPass, databasePass)
    return result; //it will return true / false
}