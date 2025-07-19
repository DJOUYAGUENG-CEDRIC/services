const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
//   service: 'smtp',
  host: 'gsmtp.gmail.com',         // Ton serveur SMTP (ex : smtp.sendinblue.com)
  port: 587,                         // Souvent 587 pour TLS / STARTTLS
  secure: false,
  auth: {
    user: 'atabongwilly22@gmail.com',
    pass: 'gjsk zqte ejzq ajee'
  },
  tls: {
    rejectUnauthorized: false    // Optionnel pour certains environnements
  }
});

async function sendVerificationEmail(email, token) {
  const link = `http://localhost:3001/api/verify-email/${token}`;

  await transporter.sendMail({
    from: 'atabongwilly22@gmail.com',
    to: email,
    subject: 'Vérification de votre adresse email',
    html: `<p>Cliquez ici pour vérifier votre adresse : <a href="${link}">${link}</a></p>`
  });
}

module.exports = sendVerificationEmail;
