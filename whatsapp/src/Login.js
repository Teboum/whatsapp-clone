import React, { useRef, useState } from 'react';
import './App.css';
import './Demo.css';
import 'react-phone-number-input/style.css';
import { FileDrop } from 'react-file-drop';
import PhoneInput from 'react-phone-number-input';
import Cookie from 'js-cookie';
import axios, { authHeader } from './axios';
import { ChatState } from './context/CharProvider';

// Photos de profil hébergées sur Cloudinary (envoi direct depuis le navigateur).
const CLOUDINARY_URL = 'https://api.cloudinary.com/v1_1/daotio9px/image/upload';
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/jpg'];

const NAME_FORMAT = /^[a-zA-Z|| ]+$/;
const PHONE_FORMAT = /^\+(?:[0-9] ?){6,14}[0-9]$/;

const dropZoneStyle = {
  border: '1px solid black',
  width: '15%',
  color: 'black',
  padding: 20,
};

// Envoie la photo sur Cloudinary et renvoie son URL.
const uploadPicture = (file) => {
  const form = new FormData();
  form.append('file', file);
  form.append('upload_preset', 'whats-mern');
  form.append('cloud_name', 'daotio9px');
  return fetch(CLOUDINARY_URL, { method: 'post', body: form })
    .then((res) => res.json())
    .then((data) => data.url.toString());
};

// Page de connexion en deux étapes :
//   1. nom, numéro et photo facultative → le serveur génère un code ;
//   2. saisie du code à 6 chiffres → connexion.
// En démo, le code s'affiche à l'écran au lieu d'être envoyé par SMS.
function Login() {
  const { setUser, token, setToken, setImage } = ChatState();
  const [picture, setPicture] = useState(null);
  const [picURL, setPicURL] = useState(false);
  const [error, setError] = useState(false);
  const [tel, setTel] = useState('');
  const [name, setName] = useState('');
  // Code en attente de vérification (gardé un jour en cookie).
  const [code, setCode] = useState(Cookie.get('code') || false);
  const fileInput = useRef(null);

  const selectPicture = (file) => {
    setPicURL(false);
    setPicture(file);
    setPicURL(URL.createObjectURL(file));
  };

  const removePicture = () => {
    setPicture(null);
    setPicURL(false);
  };

  // Étape 1 : demande d'un code au serveur.
  const requestCode = (pictureUrl) =>
    axios
      .post('/login', {
        name,
        phone: tel,
        ...(pictureUrl && { picture: pictureUrl }),
      })
      .then(({ data }) => {
        setCode(data.code);
        setToken(data.token);
        Cookie.set('code', data.code, { expires: 1 });
        Cookie.set('token', data.token, { expires: 1 });
      });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!NAME_FORMAT.test(name)) return setError('Name Format Incorrect !');
    if (!tel.match(PHONE_FORMAT)) return setError('Telephone format is incorrect !');

    if (!picture) {
      requestCode().catch((err) => setError(err.message));
    } else if (IMAGE_TYPES.includes(picture.type)) {
      uploadPicture(picture)
        .then(requestCode)
        .catch((err) => {
          console.log(err);
          setError(err.message);
        });
    } else {
      setError('Photo : formats acceptés JPG ou PNG');
    }
  };

  // Étape 2 : vérification du code.
  const handleCodeSubmit = (e) => {
    e.preventDefault();
    const typedCode = e.target.code.value;
    if (typedCode.length < 6) return setError('code Must contains 6 numbers');

    axios
      .post('/login-code', { code: typedCode }, authHeader(token))
      .then(({ data }) => {
        setError(false);
        setCode(false);
        Cookie.remove('code');
        Cookie.set('token', data.token, { expires: 1 });
        setToken(data.token);
        const image = data.picture;
        sessionStorage.setItem('image', image);
        setImage(image);
        setUser(data.user);
        localStorage.setItem('user', JSON.stringify(data.user));
      })
      .catch((err) => {
        console.log(err);
        setError(err.message);
      });
  };

  return (
    <div className="login app__body">
      <div className="login__header">
        <h1>WhatsClone</h1>
      </div>

      <div className="login__main">
        {code ? (
          <form onSubmit={handleCodeSubmit}>
            <label>Enter the 6-digit code you received</label>
            <input
              type="number"
              name="code"
              placeholder="CODE..."
              onFocus={() => setError(false)}
            />
            <input type="submit" value="Send" />
            {error && <p className="login__error">{error}</p>}
            <p className="login__error">
              Votre Code est : {code} <br />
              Version de démonstration : le code s'affiche ici au lieu d'être envoyé par SMS.
            </p>
          </form>
        ) : (
          <form className="login__form" onSubmit={handleSubmit}>
            {/* Photo de profil : clic ou glisser-déposer */}
            <div
              className="drag"
              style={dropZoneStyle}
              onClick={() => fileInput.current.click()}
              onMouseUpCapture={() => setPicURL(false)}
            >
              {picURL ? (
                <>
                  <img alt="Aperçu" style={{ maxWidth: '100%', height: '100%' }} src={picURL} />
                  <img
                    alt="Supprimer"
                    className="delete__icon"
                    src="delete.png"
                    onClick={removePicture}
                  />
                </>
              ) : (
                <FileDrop
                  onDrop={(files, event) => {
                    event.preventDefault();
                    selectPicture(files[0]);
                  }}
                >
                  Click or Drop Profile Picture
                </FileDrop>
              )}
            </div>

            <div className="login__form__right">
              <input
                type="file"
                name="picture"
                hidden
                onChange={(e) => selectPicture(e.target.files[0])}
                ref={fileInput}
              />
              <h2>Enter your phone number to receive a login code</h2>
              <label id="clear-drag">Name: </label>
              <input
                type="text"
                name="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onFocus={() => setError(false)}
                placeholder="Enter Your Name"
              />
              <label>Telephone: </label>
              <PhoneInput
                placeholder="Enter phone number"
                value={tel}
                onChange={setTel}
                onFocus={() => setError(false)}
              />
              <input type="submit" value="Validez ...!" className="login__button" />
              {error && <p className="login__error">{error}</p>}
            </div>
          </form>
        )}

        <div className="login__footer">
          <div className="login__footer__list login__feature">
            <h3 className="login__footer__titles">Messages en temps réel</h3>
            <p>Discussions instantanées avec Socket.IO</p>
          </div>
          <div className="login__footer__list login__feature">
            <h3 className="login__footer__titles">Messages vocaux</h3>
            <p>Enregistre et envoie des messages audio</p>
          </div>
          <div className="login__footer__list login__feature">
            <h3 className="login__footer__titles">Connexion par code</h3>
            <p>Code à 6 chiffres (envoi SMS désactivé en démo)</p>
          </div>
          <div className="login__footer__list login__feature">
            <h3 className="login__footer__titles">Projet d'apprentissage</h3>
            <p>React, Node.js, Express, MongoDB</p>
          </div>
          <p className="login__disclaimer">
            Projet personnel réalisé dans un but d'apprentissage, inspiré de
            WhatsApp. Non affilié à WhatsApp ni à Meta.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
