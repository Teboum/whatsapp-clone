import React from 'react';
import InsertEmoticonIcon from '@material-ui/icons/InsertEmoticon';
import MicIcon from '@material-ui/icons/Mic';
import SendIcon from '@material-ui/icons/Send';
import CancelIcon from '@material-ui/icons/Cancel';
import StopIcon from '@material-ui/icons/Stop';
import DeleteIcon from '@material-ui/icons/Delete';
import { formatDuration } from './chatUtils';

const iconStyle = { cursor: 'pointer' };
const redIconStyle = { color: 'red', cursor: 'pointer' };

// Pied du chat. Trois états :
//   - saisie : champ texte, boutons Envoyer et Micro ;
//   - enregistrement : indicateur rouge + chrono, boutons Annuler et Stop ;
//   - vocal prêt : lecteur pour réécouter, boutons Annuler et Envoyer.
function ChatFooter({ input, setInput, recorder, onSend }) {
  const { isRecording, voiceFile } = recorder;

  return (
    <div className="chat__footer">
      <InsertEmoticonIcon />

      {/* Le formulaire permet d'envoyer un texte avec la touche Entrée. */}
      <form>
        {isRecording ? (
          <div className="chat__recording">
            <span className="chat__recordingDot" />
            Enregistrement… {formatDuration(recorder.seconds)}
          </div>
        ) : voiceFile ? (
          <audio src={recorder.previewUrl} controls />
        ) : (
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              recorder.micDenied
                ? 'Micro refusé : autorise-le dans les paramètres du navigateur'
                : 'Type a message'
            }
            className={recorder.micDenied ? 'chat__micDenied' : null}
          />
        )}
        <button onClick={onSend} type="submit">
          send a message
        </button>
      </form>

      {isRecording ? (
        <>
          <DeleteIcon style={redIconStyle} titleAccess="Annuler" onClick={recorder.cancel} />
          <StopIcon
            style={redIconStyle}
            titleAccess="Arrêter l'enregistrement"
            onClick={recorder.stop}
          />
        </>
      ) : voiceFile ? (
        <>
          <CancelIcon style={redIconStyle} titleAccess="Annuler" onClick={recorder.cancel} />
          <SendIcon style={iconStyle} titleAccess="Envoyer" onClick={onSend} />
        </>
      ) : (
        <>
          <SendIcon style={iconStyle} titleAccess="Envoyer" onClick={onSend} />
          <MicIcon
            style={iconStyle}
            titleAccess="Enregistrer un vocal"
            onClick={recorder.start}
          />
        </>
      )}
    </div>
  );
}

export default ChatFooter;
