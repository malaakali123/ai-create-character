'use client'
import React from 'react'
import {detectAvatarReaction,pickIdleMove,type TsMeshMove} from '@/lib/avatar-director'
import {sanitizeLiveViewerMotion,type LiveViewerMotion} from '@/lib/live-viewer'
import {getCachedMeshSource} from '@/lib/mesh-cache'
import MeshView,{type MeshProps} from './MeshView'
export type {AssistantReplySignal} from './MeshView'
export type {TsukinagiAvatar,Controls,VoiceSource} from './mesh-runtime'

export type TsMeshPanelProps=MeshProps & {motion?:Partial<LiveViewerMotion>|null}
function TsMeshPanel({motion,controls,...props}:TsMeshPanelProps){
  const m=sanitizeLiveViewerMotion(motion)
  // Only explicitly stored legacy values should supersede ZIP defaults.
  const legacy:Record<string,number>={}
  for(const key of ['physics','breath','wind','energy'] as const){
    if(motion?.[key]!=null||motion?.preset!=null)legacy[key]=m[key]
  }
  return <MeshView {...props} controls={{...legacy,...controls}}
    getSource={getCachedMeshSource} reaction={detectAvatarReaction}
    idleGapSec={m.idleGapSec}
    idleMove={(age,recent)=>pickIdleMove(age,recent as TsMeshMove[],m.preset)}/>
}
export default React.memo(TsMeshPanel)
