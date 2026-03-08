const axios = require("axios");
const User = require('../../Model/User');

async function user(req, res, next) {

    let uid = req.params.user_id;
    try {
        const user = await User.findById(uid);
       
        if (user == null) {
            res.status(404).json({ "message": `No user with id ${uid}` });
        } else {
            req.user = user;
            next()
        }
    } catch (error) {
        res.status(404).json({ message: "Invalide user id"});
    }
}

async function projection(req, res, next) {

    let projection_id = req.params.projection_id;
    let projection;
    // get projection by id
    await axios.get(`${process.env.PROJECTION_SERVER}/${projection_id}`).then(res => {
        projection = res.data.projection;
    }).catch((error) => console.log(error)
    );

    // if the projection don't exist
    if (projection == null) {
        res.status(404).json({ 
            'message': `No projection with id = ${projection_id}` ,
            'projection' :projection,
        });
    } else {
        req.projection = projection;
        next();
    }
}

module.exports = {user, projection}