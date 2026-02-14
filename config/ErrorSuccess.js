export const errorSuccess = (res, code, message, info) => {
  
    switch(code){
        case (200): res.status(200).send({success: true, message: message || 'Data Fetched Successfully.', info})
        break;
        case (201): res.status(201).send({success: true, message: message || 'User Created Successfully.', info})
        break;
        case (301): res.status(301).send({success: false, message: 'URL moved Permanently.'})
        break;
        case (400): res.status(400).send({success: false, message: message || 'Please enter all the required information.'})
        break;
        case (401): res.status(401).send({success: false, message: 'Invalid Credentials. Please use the correct email/username or password.'})
        break;
        case (403): res.status(403).send({success: false, message: 'Unauthorized Request. Please login as admin to use this resource.'})
        break;
        case (404): res.status(404).send({success: false, message: 'The request does not exist.'})
        break;
        case (409): res.status(409).send({success: false, message: message || 'Username or Email already exists. Please choose another one.'})
        break;
        case (429): res.status(429).send({success: false, message: 'Too many requests. Please try after some time.'})
        break;
        case (500): res.status(500).send({success: false, message: 'Internal Server Error. Please try after some time.'})
        break;
    }

}