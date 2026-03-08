const express = require("express");
const authController = require('../../app/http/Controller/UserController');
const {user,projection} = require('../../app/http/Middleware/AppMiddleWare');
const auth = require('../../app/http/Middleware/AuthMiddleWare');
const DiffusionController = require("../../app/http/Controller/DiffusionController");
const route = express.Router();
const contactController = require('../../app/http/Controller/ContactController');

// ➕ Ajouter un message de contact
route.post('/contact-message', contactController.create);
route.get('/contact-message', auth, contactController.getAll);
route.get('/contact-message/:id', auth, contactController.getById);
route.patch('/contact-message/:id/read', auth, contactController.markAsRead);
route.delete('/contact-message/:id', auth, contactController.delete);

// 🔐 Authentification and user management
route.post('/register', authController.register);
route.get('/verify-email/:token', authController.verifyEmail);
route.get('/verify-fail', authController.verifyEmailFail);
route.get('/verify-success', authController.verifyEmailSuccess);
route.post('/login', authController.login);
route.post('/refresh-token', authController.refresh);
route.get('/user',auth, authController.getuser);
route.get('/user/count', authController.getTotalUsers);


// diffusion routes
route.get('/diffusion/join-room/:diffid', DiffusionController.joinRoom);
route.get('/diffusion/add-user/:diffid',auth, DiffusionController.addUserToDiffusion);
route.get('/diffusion/live/count', DiffusionController.liveCount);
route.post('/diffusion/create/:user_id/:projection_id',[user,projection], DiffusionController.createDiffusion);

// payement route
route.post('/ticket/generate_redirect_links', authController.generateLinks);
route.get('/payment-success', authController.paymentSuccess);
route.get('/payment-failure', authController.paymentFail);
route.get('/complete_payment/tickets', authController.createTicketFromToken);

// test routes
route.get('/test', DiffusionController.jobTest);
module.exports = route