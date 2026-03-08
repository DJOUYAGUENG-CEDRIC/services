const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const User = require('../../Model/User');
const nodemailer = require('nodemailer');
const { default: axios } = require('axios');

const generateAccessToken = (user) => {
  return jwt.sign({ id: user._id, name: user.name, email:user.email }, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: '15m'
  });
};

const generateRefreshToken = (user) => {
  return jwt.sign({ id: user._id }, process.env.REFRESH_TOKEN_SECRET, {
    expiresIn: '7d'
  });
};

const authController = {
  // ✅ Inscription avec envoi d’email
  register: async (req, res) => {
    try {
      const { fullName, email, password } = req.body;
      const existingUser = await User.findOne({ email });

      if (existingUser) {
        return res.status(409).json({ message: 'Utilisateur déjà existant.' });
      }

      const hashedPassword = await bcrypt.hash(password, 12);

      const newUser = new User({
        name:fullName,
        email,
        password: hashedPassword,
        emailVerified: false
      });

      const savedUser = await newUser.save();

      // 🔔 Envoi d’un email de vérification
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT,
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });

      const verificationToken = jwt.sign({ id: savedUser._id }, process.env.ACCESS_TOKEN_SECRET, { expiresIn: '1d' });

      const verificationUrl = `${process.env.BASE_URL}/verify-email/${verificationToken}`;

      await transporter.sendMail({
        from: process.env.SMTP_USER,
        to: email,
        subject: 'Vérifie ton email 📩',
        html: `<p>Bienvenue ${fullName}, clique ici pour vérifier ton email : <a href="${verificationUrl}">Confirmer</a></p>`
      });
      console.log(verificationUrl)
      res.status(201).json({ message: 'Compte créé. Vérifie ton email pour activer ton compte.' });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  },

  
  // ✅ Vérification d’email
  verifyEmail: async (req, res) => {
    try {
      const { token } = req.params;
      const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
      const user = await User.findById(decoded.id);
      if (!user) return res.status(404).json({ message: 'Utilisateur introuvable.' });

      user.emailVerified = true;
      await user.save();
      return res.redirect(`${process.env.BASE_URL}/verify-success?email=${user.email}`);
    } catch (err) {
      return res.redirect(`${process.env.BASE_URL}/verify-fail`);
    }
  },

  verifyEmailSuccess: (req, res) =>{
    const { email } = req.query;
    return res.json(`L'adresse email ${email} a ete verifie avec succes. Merci de rejoindre la communaute`)
  },
  // 🔐 Connexion avec access + refresh tokens
  login: async (req, res) => {
    try {
      const { email, password } = req.body;
      const user = await User.findOne({ email });

      if (!user) {
        return res.status(401).json({ message: "vos identifiants sont invalides.Verifiez a nouveau." });
      }
      if (!user.emailVerified) {
        return res.status(401).json({ message: "Votre email n'est pas vérifié. Vous devez le faire pour pouvoir vous connecter a votre compte.Ouvrez votre boite mail et cliquez sur le lien de verification." });
      }

      const match = await bcrypt.compare(password, user.password);
      if (!match) return res.status(401).json({ message: "vos identifiants sont invalides.Verifiez a nouveau." });

      const accessToken = generateAccessToken(user);
      const refreshToken = generateRefreshToken(user);

      res.status(200).json({ accessToken: `Bearer ${accessToken}`, refreshToken });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  },

  // 🔄 Rafraîchir l'access token
  refresh: async (req, res) => {
    const { refreshToken } = req.body;

    if (!refreshToken) return res.status(401).json({ message: 'Token manquant.' });

    try {
      const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
      const user = await User.findById(decoded.id);
      if (!user) return res.status(404).json({ message: 'Utilisateur introuvable.' });

      const newAccessToken = generateAccessToken(user);
      res.status(200).json({ accessToken: newAccessToken });
    } catch (error) {
      res.status(403).json({ message: 'Token expiré ou invalide.' });
    }
  },
  getuser: function(req, res){

    return res.status(200).json({
        'user': req.user
    });
  },
  getTotalUsers: async function(req, res){
    return res.status(200).json({
        'total': await User.countDocuments({emailVerified:true})
    });
  },

  createTicketFromToken: async (req, res) => {
    const { token } = req.query;

    try {
      const decoded = jwt.verify(token, process.env.TICKET_PAYMENT_SECRET);
      const { userId, projectionId } = decoded;
      // 💳 Créer le ticket ici
      const ticket = { user_id: userId, projection_id: projectionId };
      axios.post(`${process.env.TICKET_SERVICE}/api/tickets`,ticket).then(res =>{

      })

      return res.redirect(`${process.env.BASE_URL}/payment-success`);
    } catch (error) {
      return res.redirect(`${process.env.BASE_URL}/payment-failure`);
    }
  },
  
  generateLinks: async (req, res) => {
    const { userId, projectionId } = req.body;
  
    // 👇 Générer les liens dynamiques
    const { successUrl, failureUrl } = authController.generatePaymentRedirectLinks(userId, projectionId);
  
    // 👇 Les envoyer vers ton système de paiement / frontend
    res.status(200).json({
      message: 'Liens de redirection générés.',
      successUrl,
      failureUrl
    });
  },
  generatePaymentRedirectLinks : (userId, projectionId) => {
    // 1. Token sécurisé contenant les données nécessaires
    const payload = { userId, projectionId };
  
    const ticketToken = jwt.sign(payload, process.env.TICKET_PAYMENT_SECRET, {
      expiresIn: '1h'
    });
  
    // 2. Lien de succès (à utiliser par le prestataire de paiement)
    const successUrl = `${process.env.BASE_URL}/complete_payment/tickets?token=${ticketToken}`;
  
    // 3. Lien d’échec générique
    const failureUrl = `${process.env.WEB_SITE}/payment-failure`;
  
    return { successUrl, failureUrl };
  },
  
  verifyEmailFail: (req, res) =>{
    return res.status(200).json('Il semblerait que votre de lien de verification a expire');
  },
  paymentSuccess:(req, res) =>{
    return res.json("Votre payment a reussi.")
  },
  paymentFail:(req, res) =>{
    return res.json("Votre payment a echoue.")
  },
};

module.exports = authController;
