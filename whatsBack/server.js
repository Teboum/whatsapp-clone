//importing
import express from 'express';
import mongoose from 'mongoose';
import Messages from './dbMessages.js';
import cors from 'cors';
import { check } from 'express-validator';
import USER from './dbUser.js';
import env from 'dotenv';
import asyncHandler from 'express-async-handler';
import { createServer } from 'http';
import fs from 'fs-extra';
import multer from 'multer';
import path from 'path';
// Twilio (envoi du code par SMS) : désactivé, voir la route POST /login.
// import twilio from 'twilio';
env.config();
//app config
const app = express();

import {
  getTokenLogin,
  getTokenRegistration,
  isCode,
  isLogin,
} from './utils.js';

const httpServer = createServer(app);

const port = process.env.PORT || 9000;

// const pusher = new Pusher({
//   appId: "1198267",
//   key: "b19265744ce797e7dc48",
//   secret: "78f4f34749d3fd7009de",
//   cluster: "eu",
//   useTLS: true
// });

// pusher.trigger("my-channel", "my-event", {
//   message: "hello world",
// });
///middleware
// db.once("open", function () {
//
//   const msgCollection = db.collection("messages");
//   const changeStream = msgCollection.watch({
//     $match: { "fullDocument._id": _id },
//   });
//   changeStream.on("change", (change) => {
//     console.log(change, "change");
//     if (change.operationType == "update") {
//       var messageDetails =
//         change.updateDescription.updatedFields[
//           Object.keys(change.updateDescription.updatedFields)[0]
//         ];
//       // pusher.trigger("messages", "inserted", {
//       //   name: messageDetails.name,
//       //   message: messageDetails.message,
//       //   timestamp: messageDetails.timestamp,
//       //   received: messageDetails.received,
//       // });
//
//     }  else {
//       console.log("error occured");
//     }
//   });
//   console.log("db is connect");
// });

// pusher.trigger("my-channel", "my-event", {
//   message: "hello world",
// });
///middleware
app.use(express.json());
app.use(cors());

//dbconfiguration
// Secrets lus depuis l'environnement : fichier .env en local (non commité),
// variables d'environnement de Render en production. Voir .env.example.
const missingEnv = ['MONGODB_URI', 'JWT_SECRET_CODE', 'JWT_SECRET_LOGIN'].filter(
  (name) => !process.env[name]
);
if (missingEnv.length) {
  console.error(
    `Variables d'environnement manquantes : ${missingEnv.join(', ')}. ` +
      'Copie .env.example en .env et remplis les valeurs.'
  );
  process.exit(1);
}

mongoose.connect(process.env.MONGODB_URI, {
  useCreateIndex: true,
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

//????

//api routes

app.get('/messages/sync', async (req, res) => {
  Messages.findById(req.query.chatId)
    .select('_id messages')
    // .slice("messages", [+req.query.limit, +req.query.step])
    .sort({ messages: 1 })
    .exec(async function (err, data) {
      if (err) res.status(500).json({ error: err.message });
      else res.status(200).send(data.messages || []);
    });
});

app.post(
  '/messages/new',
  multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => {
        cb(null, 'vocals'); /// images--->folder destination
      },
      filename: (req, file, cb) => {
        cb(null, file.originalname + '.wav');
        //file name with extention And to store it in db
      },
    }),
  }).single('message'),
  (req, res) => {
    if (req.file) req.body.message = req.file.originalname + '.wav';
    const dbMessage = { ...req.body };
    delete dbMessage.userId;
    Messages.updateOne(
      { _id: req.body._id },
      {
        $push: {
          messages: {
            message: req.body.message,
            sender: req.body.sender,
            vocal: req.file ? true : false,
          },
        },
        lastMessage: req.file ? 'Vocal Message' : req.body.message,
      },
      { new: true },
      (err, data) => {
        if (err) {
          console.log(err);
          res.status(500).send(err);
        } else {
          res.status(201).send({
            message: req.body.message,
            sender: req.body.sender,
            vocal: req.file ? true : false,
          });
        }
      }
    );
  }
);

app.post(
  '/login',
  check('name').custom((value, { req }) => {
    if (!/^[a-zA-Z|| ]+$/.test(req.body.name)) throw 'Name Format Incorrect !';
    else return true;
  }),
  check('phone').custom((value, { req }) => {
    if (!tel.match(/^\+(?:[0-9] ?){6,14}[0-9]$/))
      throw 'Telephone format is incorrect !';
    else return true;
  }),
  async (req, res, next) => {
    const user = req.body;
    var random = Math.floor(100000 + Math.random() * 900000);
    // ----- Envoi du code par SMS avec Twilio -----
    // Désactivé dans la version en ligne : Twilio est payant et ce projet sert
    // à l'apprentissage. En démo, le code est renvoyé au client et affiché.
    //
    // Pour l'activer :
    //   1. décommenter l'import de twilio en haut du fichier et ce bloc ;
    //   2. définir TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN et TWILIO_PHONE_NUMBER
    //      (le numéro Twilio qui envoie le SMS) dans les variables d'environnement ;
    //   3. ne plus renvoyer `code` dans la réponse ci-dessous.
    //
    // const twilioClient = twilio(
    //   process.env.TWILIO_ACCOUNT_SID,
    //   process.env.TWILIO_AUTH_TOKEN
    // );
    // try {
    //   await twilioClient.messages.create({
    //     from: process.env.TWILIO_PHONE_NUMBER,
    //     to: user.phone,
    //     body: `WhatsClone - votre code de connexion : ${random}`,
    //   });
    // } catch (err) {
    //   console.log(err);
    //   return res.status(500).json({ error: "L'envoi du SMS a échoué" });
    // }
    user.code = random;
    res.status(200).json({ code: random, token: getTokenRegistration(user) });
  }
);

app.post(
  '/login-code',
  isCode,
  check('code')
    .not()
    .isEmpty()
    .isLength(6)
    .withMessage('Code contient 6 chiffres au minimum')
    .isInt()
    .withMessage('Le code est composé de chiffres'),
  async (req, res, next) => {
    if (+req.body.code === req.user.code) {
      req.user.picture === 'picture' && delete req.user.picture;
      delete req.user.code;
      req.user.active = true;
      USER.findOneAndUpdate(
        { phone: req.user.phone },
        { $set: req.user },
        { upsert: true, new: true, setDefaultsOnInsert: true },
        (err, doc) => {
          if (err) {
            console.log(err);
            res.status(500).json({ error: err });
          }

          doc = doc.toObject();
          delete doc.__v;
          const token = getTokenLogin(doc);
          return res.status(200).json({ user: { ...doc }, token: token });
        }
      );
    } else {
      res.status(403).json({ error: 'Code Incorrect' });
    }
  }
);

app.get('/search-friend', (req, res, next) => {
  var regex = (req.query.value.charAt(0) === '+', '0')
    ? new RegExp(req.query.value.slice(1))
    : new RegExp(req.query.value);
  USER.find({
    $and: [
      { phone: { $regex: regex, $options: 'i' } },
      { _id: { $ne: req.query.userId } },
    ],
  })
    .limit(5)
    .then((data) => {
      const friendsArray = [];
      data.map((elem, i) => {
        friendsArray.push({
          _id: elem._id,
          name: elem.name,
          phone: elem.phone,
          active: elem.active,
        });
      });
      return res.json(friendsArray);
    })
    .catch((err) => res.status(500).json({ error: err.message }));
});

app.get(
  '/set-chat',
  isLogin,
  asyncHandler(async (req, res) => {
    const regex = new RegExp(req.query.contactId);
    const regex2 = new RegExp(req.user._id);
    try {
      let chat = await Messages.findOne(
        {
          users: {
            $all: [req.query.contactId, req.user._id],
          },
        }
        // users: {
        //   $and: [
        //     {
        //       elemMatch: { _id: req.query.contactId },
        //     },
        //     { elemMatch: { _id: req.user._id } },
        //   ],
        // },
      )
        .select('-messages')
        .populate('users', '-password');

      if (!chat) {
        chat = await Messages.create({
          users: [req.query.contactId, req.user._id],
        });
        chat = await Messages.findById(chat._id)
          .select('-messages')
          .populate('users', '-password');

        res.status(200).json(chat);
      } else {
        res.status(200).send(chat);
      }
    } catch (err) {
      console.log(err);
      res.json({ error: err.message });
    }
  })
);

app.get(
  '/friend-list',
  isLogin,
  asyncHandler(async (req, res, next) => {
    Messages.find({
      $and: [{ users: req.query._id }],
    })
      .select('-messages')
      .populate('users', '-password')
      .sort({ updatedAt: -1 })
      .exec((err, messages) => {
        if (err) {
          res.status(500).json({ error: err.message });
        }
        res.status(200).json({ chats: messages });
      });
  })
);

app.get('/getAudio', (req, res) => {
  res.set('content-type', 'audio/wav');
  res.set('accept-ranges', 'bytes');
  console.log(req.query);
  const rStream = fs.createReadStream(
    path.join(__dirname, '/vocals/' + req.query._id)
  );

  rStream.on('data', (chunkData) => {
    res.write(chunkData);
  });
  rStream.on('end', () => {
    res.end();
  });
  rStream.on('error', (err) => {
    console.log(err);
    res.end({ error: 'file not found' });
  });
});
//-----deploy-----//

const __dirname = path.resolve();
console.log(__dirname);
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '/whatsapp/build')));
  app.get('*', (req, res, next) => {
    res.sendFile(path.resolve(__dirname, 'whatsapp', 'build', 'index.html'));
  });
}
//----deploy-----//

//listen
httpServer.listen(port, () => console.log(`Listening on port: ${port}`));

//-------------Socket.IO-----------//
import { Server } from 'socket.io';
import expressAsyncHandler from 'express-async-handler';

const io = new Server(httpServer, {
  pingTimeout: 600000,
  cors: {
    origin: 'http://localhost:3000',
  },
});
io.on('connection', (socket) => {
  // Chaque utilisateur rejoint une room à son id pour recevoir ses messages.
  socket.on('setup', (id) => {
    socket.join(id);
  });
  socket.on('newMessage', (newMessage) => {
    socket.in(newMessage.remoteId).emit('message received', newMessage);
  });

  socket.on('inRoom', (ids) => {
    socket.in(ids.remoteId).emit('inRoom', ids.id);
  });
  socket.on('outRoom', (ids) => {
    socket.in(ids.remoteId).emit('leave', ids.id);
  });

  // À la déconnexion, socket.io retire automatiquement le socket de ses rooms.
});

