'use client'
// Adapt inside the existing chat component. Keep its existing audio player and one playback owner.
import React from 'react'
import TsMeshPanel from '../components/TsMeshPanel'
import {unlockMeshVoice,type Controls,type VoiceSource} from '../components/mesh-runtime'
import type {AssistantReplySignal} from '../components/MeshView'
type Chat={
  character:{id:string,zip:string,settings:Controls,poster?:string,name:string}
  assistantAudio:HTMLAudioElement|null
  remoteVoice:MediaStream|null
  assistantAnalyser:AnalyserNode|null
  speaking:boolean
  generating:boolean
  lastCompletedAssistantReply:AssistantReplySignal|null
  typingTimeMs:number
}
export function ChatSlot(p:Chat){
  const c=p.character
  const voice:VoiceSource|null=p.remoteVoice?{kind:'stream',stream:p.remoteVoice}
    :p.assistantAnalyser?{kind:'analyser',analyser:p.assistantAnalyser}
    :p.assistantAudio?{kind:'audio',audio:p.assistantAudio}:null
  return <div style={{height:'100%',minHeight:360,position:'relative'}}>
    <TsMeshPanel characterId={c.id} url={c.zip} controls={c.settings} voice={voice}
      posterImage={c.poster} characterName={c.name} latestReply={p.lastCompletedAssistantReply}
      isSpeaking={p.speaking} isThinking={p.generating} userTypingAt={p.typingTimeMs}
      showMoves={false} onIssue={error=>console.warn('Avatar unavailable',error.name)}/>
  </div>
}
// Call synchronously on the existing Enable voice / Join call gesture, before awaiting TTS.
export function enableVoice(){
  return unlockMeshVoice()
}
