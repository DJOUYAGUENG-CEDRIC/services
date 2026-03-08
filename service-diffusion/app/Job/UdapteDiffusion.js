const Diffusion = require('../Model/Diffusion');
const axios = require('axios');
const User = require('../Model/User');
const nodemailer = require('nodemailer');

const STATUS = {
  PENDING: 'PENDING',
  LIVE: 'LIVE',
  EXPIRED: 'EXPIRED'
};

async function updateDiffusionStatus() {
  try {
    const now = new Date();
    const diffusions = await Diffusion.find({ status: { $in: [STATUS.PENDING, STATUS.LIVE] } });

    for (const diff of diffusions) {
      const start = new Date(diff.streamableAt).getTime();
      const end = start + diff.duration * 1000;
      const nowTime = now.getTime();

      let newStatus = diff.status;

      if (nowTime >= start && nowTime <= end && diff.status !== STATUS.LIVE) {
        newStatus = STATUS.LIVE;
      } else if (nowTime > end && diff.status !== STATUS.EXPIRED) {
        newStatus = STATUS.EXPIRED;
      }

      if (newStatus !== diff.status) {
        diff.status = newStatus;
        await diff.save();

        const users = await User.find();
        // 💌 Notifier les utilisateurs (exemple avec console)
        for (const user_email of users) {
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

          await transporter.sendMail({
            from: process.env.SMTP_USER,
            to: user_email.email,
            subject: 'Une diffusion est disponible 📩',
            html: `Hi! bonjour! Une diffusion est en cours. Vous pouvez ouvrir votre app et commencer a visionner.`
          });
        }
        
      }
    }

  } catch (err) {
    console.log("Erreur dans updateDiffusionStatus:", err.message);
  }
}

module.exports = updateDiffusionStatus;
