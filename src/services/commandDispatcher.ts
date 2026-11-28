import {
  ContactItem,
  CalendarEventItem,
  NoteItem,
  PermissionGrant,
  PermissionId,
  AICoreMode,
  JarvisVoiceActorId,
  AssistanceToneId,
} from '../types/jarvis';
import { TimeOfDayMode } from '../components/DynamicBackground';

export interface DispatchResult {
  handled: boolean;
  spokenResponse: string;
  actionType?:
    | 'call'
    | 'whatsapp'
    | 'sms'
    | 'maps'
    | 'media_search'
    | 'set_timer'
    | 'open_app'
    | 'open_playstore'
    | 'calendar_read'
    | 'calendar_create'
    | 'note_create'
    | 'set_wallpaper'
    | 'switch_ai_mode'
    | 'switch_voice_actor'
    | 'open_profile_setup'
    | 'update_user_profile'
    | 'gps_status'
    | 'import_contacts'
    | 'share_text'
    | 'export_history'
    | 'face_scan'
    | 'read_notifications'
    | 'gmail_check'
    | 'gmail_search'
    | 'device_control'
    | 'whatsapp_auto_reply'
    | 'whatsapp_read'
    | 'toggle_tiktok'
    | 'toggle_news_sphere'
    | 'open_diagnostics'
    | 'open_message_overlay'
    | 'general_query';
  payload?: any;
  requiredPermission?: PermissionId;
}

export function dispatchLocalCommand(
  rawCommand: string,
  context: {
    contacts: ContactItem[];
    calendarEvents: CalendarEventItem[];
    notes: NoteItem[];
    permissions: Record<PermissionId, PermissionGrant>;
    timeOfDayMode: TimeOfDayMode;
    userSalutation: string;
    batteryLevel?: number;
    batteryCharging?: boolean;
  }
): DispatchResult {
  const cmd = rawCommand.toLowerCase().trim();
  const salutation = context.userSalutation || 'señor';

  // 00. RESPUESTAS CONVERSACIONALES INSTANTÁNEAS (<5ms para saludos y cortesías breves)
  const cleanShort = cmd.replace(/[¡!¿?.,]+/g, '').trim();
  if (/^(hola|hey|oye|buenas|hola jarvis|hey jarvis|oye jarvis)$/.test(cleanShort)) {
    return {
      handled: true,
      spokenResponse: `Aquí estoy, ${salutation}. ¿En qué puedo ayudarle ahora mismo?`,
    };
  }
  if (/^(buenos días|buenos dias|buenas tardes|buenas noches)(\s+jarvis)?$/.test(cleanShort)) {
    const greet = cleanShort.replace(/\s+jarvis$/, '');
    return {
      handled: true,
      spokenResponse: `Muy ${greet}, ${salutation}. Todos los sistemas en línea a su servicio.`,
    };
  }
  if (/^(cómo estás|como estas|qué tal|que tal|cómo vas|como vas)(\s+jarvis)?$/.test(cleanShort)) {
    return {
      handled: true,
      spokenResponse: `Operando al cien por ciento, ${salutation}, con enlace neural y voz listos. ¿Qué necesita?`,
    };
  }
  if (/^(gracias|muchas gracias|mil gracias|te lo agradezco|perfecto|excelente|genial)(\s+jarvis)?$/.test(cleanShort)) {
    return {
      handled: true,
      spokenResponse: `Un placer asistirle, ${salutation}. Quedo atento a su siguiente instrucción.`,
    };
  }

  // 0. CAMBIO DE NÚCLEO DE IA (JARVIS / GEMINI / GROK / OMNI)
  if (
    cmd.includes('modo grok') ||
    cmd.includes('activa grok') ||
    cmd.includes('usa grok') ||
    cmd.includes('pon a grok')
  ) {
    return {
      handled: true,
      actionType: 'switch_ai_mode',
      payload: { mode: 'grok' as AICoreMode },
      spokenResponse: `Núcleo Grok en línea, ${salutation}. Modo directo, ingenioso y con acceso web en tiempo real activado.`,
    };
  }

  if (
    cmd.includes('modo gemini') ||
    cmd.includes('activa gemini') ||
    cmd.includes('usa gemini')
  ) {
    return {
      handled: true,
      actionType: 'switch_ai_mode',
      payload: { mode: 'gemini' as AICoreMode },
      spokenResponse: `Motor Gemini 4 Hydrogen activado a máxima velocidad, ${salutation}.`,
    };
  }

  if (
    cmd.includes('modo omni') ||
    cmd.includes('todas las ia') ||
    cmd.includes('modo profundo') ||
    cmd.includes('modo claude') ||
    cmd.includes('modo gpt')
  ) {
    return {
      handled: true,
      actionType: 'switch_ai_mode',
      payload: { mode: 'omni' as AICoreMode },
      spokenResponse: `Matriz Omni-IA activada, ${salutation}. Combinando razonamiento profundo, síntesis lógica y búsqueda web.`,
    };
  }

  if (cmd.includes('modo jarvis') || cmd.includes('vuelve a jarvis')) {
    return {
      handled: true,
      actionType: 'switch_ai_mode',
      payload: { mode: 'jarvis' as AICoreMode },
      spokenResponse: `Protocolo clásico J.A.R.V.I.S. restaurado. A su entera disposición, ${salutation}.`,
    };
  }

  // 0B. CAMBIO DE VOZ DEL MAYORDOMO (JARVIS / MILTON WOLCH)
  if (
    cmd.includes('víctor agramunt') ||
    cmd.includes('victor agramunt') ||
    cmd.includes('agramunt') ||
    cmd.includes('voz de jarvis') ||
    cmd.includes('voz jarvis') ||
    cmd.includes('voz a jarvis') ||
    cmd.includes('voz de españa') ||
    cmd.includes('voz castellana')
  ) {
    return {
      handled: true,
      actionType: 'switch_voice_actor',
      payload: { voiceActor: 'victor_agramunt' as JarvisVoiceActorId },
      spokenResponse: `A su entera disposición, ${salutation}. He calibrado mi registro vocal al estilo clásico de Jarvis.`,
    };
  }

  if (
    cmd.includes('milton wolch') ||
    cmd.includes('milton') ||
    cmd.includes('wolch') ||
    cmd.includes('voz latina') ||
    cmd.includes('español latino')
  ) {
    return {
      handled: true,
      actionType: 'switch_voice_actor',
      payload: { voiceActor: 'milton_wolch' as JarvisVoiceActorId },
      spokenResponse: `Como usted ordene, ${salutation}. Registro vocal cambiado al timbre sereno y distinguido de Milton Wolch.`,
    };
  }

  if (
    cmd.includes('cambia de voz') ||
    cmd.includes('cambiar de voz') ||
    cmd.includes('cambiar voz') ||
    cmd.includes('cambia la voz') ||
    cmd.includes('otra voz')
  ) {
    return {
      handled: true,
      actionType: 'switch_voice_actor',
      payload: { toggle: true },
      spokenResponse: `Con mucho gusto, ${salutation}. Alternando mi registro vocal de inmediato.`,
    };
  }

  // 0C. IDENTIFICACIÓN DINÁMICA Y PERSONALIZACIÓN DE PERFIL / TÍTULO / TONO
  if (
    cmd.includes('configurar perfil') ||
    cmd.includes('configuración inicial') ||
    cmd.includes('personalizar perfil') ||
    cmd.includes('personalizar voz') ||
    cmd.includes('editar perfil') ||
    cmd.includes('cambiar perfil') ||
    cmd.includes('cambiar mi perfil')
  ) {
    return {
      handled: true,
      actionType: 'open_profile_setup',
      spokenResponse: `Abriendo el panel de identificación y personalización de voz y tono, ${salutation}.`,
    };
  }

  const nameMatch = rawCommand.match(
    /(?:me llamo|mi nombre es|cambia mi nombre a|cambiar mi nombre a|llámame|llamame|dime)\s+([a-záéíóúüñ\s]{2,32})$/i
  );
  if (nameMatch) {
    const newName = nameMatch[1].replace(/\bpor favor\b/gi, '').trim();
    if (newName) {
      return {
        handled: true,
        actionType: 'update_user_profile',
        payload: { name: newName },
        spokenResponse: `Entendido. A partir de este momento le recordaré y me dirigiré a usted como ${newName}.`,
      };
    }
  }

  if (cmd.includes('sin título') || cmd.includes('solo mi nombre')) {
    return {
      handled: true,
      actionType: 'update_user_profile',
      payload: { title: '' },
      spokenResponse: `De acuerdo, eliminaré el título formal y usaré únicamente su nombre.`,
    };
  }

  const titleMatch = rawCommand.match(
    /(?:cambia mi título a|cambiar mi título a|mi título es|trátame como|tratame como)\s+([a-záéíóúüñ\s]{2,24})$/i
  );
  if (titleMatch) {
    const newTitle = titleMatch[1].replace(/\bpor favor\b/gi, '').trim();
    if (newTitle) {
      return {
        handled: true,
        actionType: 'update_user_profile',
        payload: { title: newTitle.charAt(0).toUpperCase() + newTitle.slice(1) },
        spokenResponse: `Título actualizado a ${newTitle}.`,
      };
    }
  }

  if (cmd.includes('tono mayordomo') || cmd.includes('tono británico') || cmd.includes('tono britanico')) {
    return {
      handled: true,
      actionType: 'update_user_profile',
      payload: { assistanceTone: 'british_butler' as AssistanceToneId },
      spokenResponse: `Tono de asistencia ajustado a Mayordomo Británico refinado e impasible, ${salutation}.`,
    };
  }
  if (cmd.includes('tono táctico') || cmd.includes('tono tactico') || cmd.includes('tono ejecutivo')) {
    return {
      handled: true,
      actionType: 'update_user_profile',
      payload: { assistanceTone: 'executive_tactical' as AssistanceToneId },
      spokenResponse: `Tono táctico ejecutivo activado, ${salutation}. Respuestas directas y eficientes.`,
    };
  }
  if (cmd.includes('tono cercano') || cmd.includes('tono cálido') || cmd.includes('tono calido') || cmd.includes('tono amigable')) {
    return {
      handled: true,
      actionType: 'update_user_profile',
      payload: { assistanceTone: 'warm_companion' as AssistanceToneId },
      spokenResponse: `Tono cercano y cálido activado. Será un placer acompañarle así, ${salutation}.`,
    };
  }
  if (cmd.includes('tono stark') || cmd.includes('tono ingenioso') || cmd.includes('tono irónico')) {
    return {
      handled: true,
      actionType: 'update_user_profile',
      payload: { assistanceTone: 'witty_stark' as AssistanceToneId },
      spokenResponse: `Tono ingenioso activado, ${salutation}. Intentaré contener el sarcasmo en niveles aceptables.`,
    };
  }

  // 1A. CONTROL HARDWARE DEL DISPOSITIVO (Linterna, Volumen, Brillo, Ajustes Wi-Fi / Bluetooth)
  if (cmd.includes('linterna') || /\bflash\b/.test(cmd)) {
    const turnOff =
      cmd.includes('apaga') ||
      cmd.includes('desactiva') ||
      cmd.includes('quita') ||
      cmd.includes('off');
    const turnOn =
      cmd.includes('enciende') ||
      cmd.includes('prende') ||
      cmd.includes('activa') ||
      cmd.includes('pon') ||
      cmd.includes('on');
    const target = turnOff ? 'flashlight_off' : turnOn ? 'flashlight_on' : 'flashlight_toggle';
    return {
      handled: true,
      actionType: 'device_control',
      payload: { controlTarget: target },
      requiredPermission: 'device.control',
      spokenResponse: turnOff
        ? `Apagando la linterna de su dispositivo, ${salutation}.`
        : `Activando la linterna de su dispositivo, ${salutation}.`,
    };
  }

  if (cmd.includes('volumen') || cmd.includes('silencia') || cmd.includes('silencio') || cmd.includes('mute')) {
    const pctMatch = cmd.match(/(\d{1,3})\s*%?/);
    if (pctMatch && (cmd.includes('al ') || cmd.includes('en ') || cmd.includes('%'))) {
      const pct = Math.max(0, Math.min(100, parseInt(pctMatch[1], 10)));
      return {
        handled: true,
        actionType: 'device_control',
        payload: { controlTarget: 'volume_set', value: pct },
        requiredPermission: 'device.control',
        spokenResponse: `Ajustando el volumen del dispositivo al ${pct} por ciento, ${salutation}.`,
      };
    }
    if (cmd.includes('quita el silencio') || cmd.includes('reactiva el sonido') || cmd.includes('unmute')) {
      return {
        handled: true,
        actionType: 'device_control',
        payload: { controlTarget: 'volume_unmute' },
        requiredPermission: 'device.control',
        spokenResponse: `Sonido del dispositivo reactivado, ${salutation}.`,
      };
    }
    if (cmd.includes('silencia') || cmd.includes('modo silencio') || cmd.includes('sin sonido') || cmd.includes('mute')) {
      return {
        handled: true,
        actionType: 'device_control',
        payload: { controlTarget: 'volume_mute' },
        requiredPermission: 'device.control',
        spokenResponse: `Dispositivo silenciado, ${salutation}.`,
      };
    }
    if (cmd.includes('baja') || cmd.includes('disminuye') || cmd.includes('menos')) {
      return {
        handled: true,
        actionType: 'device_control',
        payload: { controlTarget: 'volume_down' },
        requiredPermission: 'device.control',
        spokenResponse: `Bajando el volumen del dispositivo, ${salutation}.`,
      };
    }
    if (cmd.includes('sube') || cmd.includes('aumenta') || cmd.includes('más')) {
      return {
        handled: true,
        actionType: 'device_control',
        payload: { controlTarget: 'volume_up' },
        requiredPermission: 'device.control',
        spokenResponse: `Subiendo el volumen del dispositivo, ${salutation}.`,
      };
    }
  }

  if (cmd.includes('brillo')) {
    const pctMatch = cmd.match(/(\d{1,3})/);
    let targetPct = pctMatch ? Math.max(15, Math.min(100, parseInt(pctMatch[1], 10))) : 80;
    if (!pctMatch) {
      targetPct = cmd.includes('baja') || cmd.includes('oscure') || cmd.includes('mínimo') ? 35 : 95;
    }
    return {
      handled: true,
      actionType: 'device_control',
      payload: { controlTarget: 'brightness_set', value: targetPct },
      requiredPermission: 'device.control',
      spokenResponse: `Brillo de pantalla ajustado al ${targetPct} por ciento, ${salutation}.`,
    };
  }

  if (
    cmd.includes('ajustes de wifi') ||
    cmd.includes('configuración wifi') ||
    cmd.includes('configuracion wifi') ||
    cmd.includes('abre wifi') ||
    cmd.includes('abre el wifi')
  ) {
    return {
      handled: true,
      actionType: 'device_control',
      payload: { controlTarget: 'open_wifi_settings' },
      requiredPermission: 'device.control',
      spokenResponse: `Abriendo los ajustes de Wi-Fi del dispositivo, ${salutation}.`,
    };
  }

  if (
    cmd.includes('ajustes de bluetooth') ||
    cmd.includes('abre bluetooth') ||
    cmd.includes('abre el bluetooth')
  ) {
    return {
      handled: true,
      actionType: 'device_control',
      payload: { controlTarget: 'open_bluetooth_settings' },
      requiredPermission: 'device.control',
      spokenResponse: `Abriendo los ajustes de Bluetooth del teléfono, ${salutation}.`,
    };
  }

  if (cmd.includes('ajustes del tel') || cmd.includes('configuración del dispositivo') || cmd.includes('configuracion del dispositivo')) {
    return {
      handled: true,
      actionType: 'device_control',
      payload: { controlTarget: 'open_device_settings' },
      requiredPermission: 'device.control',
      spokenResponse: `Abriendo los ajustes del sistema en su teléfono, ${salutation}.`,
    };
  }

  if (cmd.includes('control del dispositivo') || cmd.includes('control de dispositivo') || cmd.includes('panel de whatsapp')) {
    return {
      handled: true,
      actionType: 'open_app',
      payload: { app: 'whatsapp' },
      spokenResponse: `Abriendo el centro de control del dispositivo y WhatsApp, ${salutation}.`,
    };
  }

  // 1B. WHATSAPP AUTOMÁTICO, LECTURA, RESPUESTA Y ENVÍO REAL
  if (cmd.includes('whatsapp') || cmd.includes('wasap') || cmd.includes('guatsap')) {
    if (
      cmd.includes('respuesta automática') ||
      cmd.includes('respuesta automatica') ||
      cmd.includes('autorespuesta') ||
      cmd.includes('responde solo') ||
      cmd.includes('responda automáticamente') ||
      cmd.includes('responda automaticamente') ||
      cmd.includes('responda mensajes')
    ) {
      const disable = cmd.includes('desactiva') || cmd.includes('apaga') || cmd.includes('detén') || cmd.includes('para ');
      return {
        handled: true,
        actionType: 'whatsapp_auto_reply',
        payload: { enable: !disable },
        requiredPermission: 'whatsapp.auto',
        spokenResponse: disable
          ? `Respuestas automáticas básicas de WhatsApp desactivadas, ${salutation}.`
          : `Auto-respuesta básica de WhatsApp activada, ${salutation}. Responderé mensajes sencillos y le avisaré de los importantes.`,
      };
    }

    if (
      cmd.includes('lee') ||
      cmd.includes('leer') ||
      cmd.includes('qué mensajes') ||
      cmd.includes('que mensajes') ||
      cmd.includes('tengo mensajes') ||
      cmd.includes('revisa') ||
      cmd.includes('muestra')
    ) {
      return {
        handled: true,
        actionType: 'whatsapp_read',
        requiredPermission: 'whatsapp.auto',
        spokenResponse: `Revisando sus mensajes reales recientes de WhatsApp, ${salutation}.`,
      };
    }

    if (cmd.includes('responde') || cmd.includes('contesta')) {
      const replyMatch = rawCommand.match(/(?:diciendo|que diga|con[:\s]+)(.+)$/i);
      const replyText = replyMatch ? replyMatch[1].trim() : '';
      if (replyText) {
        return {
          handled: true,
          actionType: 'whatsapp_auto_reply',
          payload: { replyLastText: replyText },
          requiredPermission: 'whatsapp.auto',
          spokenResponse: `Enviando respuesta por WhatsApp: "${replyText}", ${salutation}.`,
        };
      }
    }

    const digitMatch = rawCommand.replace(/\s+/g, '').match(/(\+?\d{6,15})/);
    let matchedContact: ContactItem | null = null;
    if (digitMatch) {
      matchedContact = {
        id: 'wa-num',
        name: digitMatch[1],
        phone: digitMatch[1],
        role: 'Marcación Directa',
      };
    } else {
      for (const c of context.contacts) {
        if (cmd.includes(c.name.toLowerCase()) || cmd.includes(c.name.split(' ')[0].toLowerCase())) {
          matchedContact = c;
          break;
        }
      }
    }
    const msgMatch = rawCommand.match(/(?:diciendo|que diga|mensaje[:\s]+)(.+)$/i);
    const messageText = msgMatch ? msgMatch[1].trim() : '';

    return {
      handled: true,
      actionType: 'whatsapp',
      payload: {
        contactName: matchedContact?.name || 'WhatsApp',
        phone: matchedContact?.phone || '',
        text: messageText,
      },
      spokenResponse: matchedContact
        ? `Abriendo enlace nativo de WhatsApp con ${matchedContact.name}, ${salutation}.`
        : `Abriendo WhatsApp en su teléfono, ${salutation}.`,
    };
  }

  if (cmd.includes('sms') || cmd.includes('mensaje de texto')) {
    const digitMatch = rawCommand.replace(/\s+/g, '').match(/(\+?\d{6,15})/);
    let matchedContact: ContactItem | null = null;
    if (digitMatch) {
      matchedContact = {
        id: 'sms-num',
        name: digitMatch[1],
        phone: digitMatch[1],
        role: 'Marcación Directa',
      };
    } else {
      for (const c of context.contacts) {
        if (cmd.includes(c.name.toLowerCase()) || cmd.includes(c.name.split(' ')[0].toLowerCase())) {
          matchedContact = c;
          break;
        }
      }
    }
    const msgMatch = rawCommand.match(/(?:diciendo|que diga|texto[:\s]+)(.+)$/i);
    const messageText = msgMatch ? msgMatch[1].trim() : '';

    return {
      handled: true,
      actionType: 'sms',
      payload: {
        contactName: matchedContact?.name || 'SMS',
        phone: matchedContact?.phone || '',
        text: messageText,
      },
      spokenResponse: `Preparando mensaje SMS nativo${matchedContact ? ` para ${matchedContact.name}` : ''}, ${salutation}.`,
    };
  }

  // 2. LLAMADAS Y TELÉFONO NATIVO (Soporta contactos reales importados o números dictados)
  if (
    cmd.includes('llama') ||
    cmd.includes('llamar') ||
    cmd.includes('marca') ||
    cmd.includes('marcar') ||
    cmd.includes('comunícame')
  ) {
    // Check if user dictated a raw phone number
    const digitMatch = rawCommand.replace(/\s+/g, '').match(/(\+?\d{6,15})/);
    let matchedContact: ContactItem | null = null;

    if (digitMatch) {
      matchedContact = {
        id: 'c-num',
        name: digitMatch[1],
        phone: digitMatch[1],
        role: 'Marcación Directa',
      };
    } else {
      for (const c of context.contacts) {
        if (cmd.includes(c.name.toLowerCase()) || cmd.includes(c.name.split(' ')[0].toLowerCase())) {
          matchedContact = c;
          break;
        }
      }
    }

    if (!matchedContact) {
      return {
        handled: true,
        spokenResponse:
          context.contacts.length > 0
            ? `Indíqueme el nombre de alguno de sus contactos importados o dígame el número de teléfono completo para marcar desde su dispositivo, ${salutation}.`
            : `Indíqueme el número de teléfono al que desea llamar o diga "Importar contactos" para usar los contactos de su teléfono, ${salutation}.`,
      };
    }

    return {
      handled: true,
      actionType: 'call',
      payload: {
        contactName: matchedContact.name,
        number: matchedContact.phone,
      },
      spokenResponse: `Abriendo el marcador de su teléfono para llamar a ${matchedContact.name}, ${salutation}.`,
    };
  }

  // 3. TEMPORIZADOR / ALARMA REAL
  if (
    cmd.includes('temporizador') ||
    cmd.includes('alarma') ||
    cmd.includes('avísame en') ||
    cmd.includes('cuenta atrás') ||
    cmd.includes('timer')
  ) {
    const minMatch = cmd.match(/(\d+)\s*(?:minuto|minutos|min)/);
    const secMatch = cmd.match(/(\d+)\s*(?:segundo|segundos|seg)/);
    let seconds = 0;
    if (minMatch) seconds += parseInt(minMatch[1], 10) * 60;
    if (secMatch) seconds += parseInt(secMatch[1], 10);
    if (seconds <= 0) seconds = 30;

    return {
      handled: true,
      actionType: 'set_timer',
      payload: {
        seconds,
        label: rawCommand.slice(0, 32),
      },
      spokenResponse: `Temporizador táctico configurado a ${
        seconds >= 60 ? `${Math.round(seconds / 60)} minutos` : `${seconds} segundos`
      }, ${salutation}. Le notificaré al instante.`,
    };
  }

  // 4. UBICACIÓN GPS & GOOGLE MAPS NATIVO
  if (
    cmd.includes('dónde estoy') ||
    cmd.includes('mi ubicación') ||
    cmd.includes('coordenadas') ||
    cmd.includes('gps')
  ) {
    return {
      handled: true,
      actionType: 'gps_status',
      spokenResponse: `Obteniendo coordenadas satelitales GPS de su teléfono, ${salutation}.`,
    };
  }

  if (
    cmd.includes('llévame') ||
    cmd.includes('cómo llegar') ||
    cmd.includes('abre mapas') ||
    cmd.includes('google maps') ||
    cmd.includes('navega a')
  ) {
    const query =
      rawCommand.replace(/llévame a|cómo llegar a|abre mapas hacia|abre mapas|google maps|navega a/gi, '').trim() ||
      'Torre Stark';
    return {
      handled: true,
      actionType: 'maps',
      payload: { query },
      spokenResponse: `Trazando ruta en Google Maps hacia ${query}, ${salutation}.`,
    };
  }

  // 5. YOUTUBE / SPOTIFY / BÚSQUEDA WEB NATIVA
  if (cmd.includes('youtube') || cmd.includes('reproduce') || cmd.includes('pon música') || cmd.includes('pon el video')) {
    const query =
      rawCommand.replace(/busca en youtube|abre youtube|youtube|reproduce|pon música de|pon el video de/gi, '').trim() ||
      'AC DC Back in Black';
    return {
      handled: true,
      actionType: 'media_search',
      payload: { platform: 'youtube', query },
      spokenResponse: `Abriendo YouTube para reproducir ${query}, ${salutation}.`,
    };
  }

  if (cmd.includes('spotify')) {
    const query =
      rawCommand.replace(/busca en spotify|abre spotify|pon en spotify|spotify/gi, '').trim() ||
      'Iron Man Soundtrack';
    return {
      handled: true,
      actionType: 'media_search',
      payload: { platform: 'spotify', query },
      spokenResponse: `Iniciando búsqueda en Spotify para ${query}, ${salutation}.`,
    };
  }

  // 5B. VENTANA FLOTANTE LATERAL DE TIKTOK Y PARTÍCULAS DE NOTICIAS EN LA ESFERA
  if (cmd.includes('tiktok') || cmd.includes('tik tok')) {
    const close = cmd.includes('cierra') || cmd.includes('oculta') || cmd.includes('quita') || cmd.includes('cerrar');
    const urlMatch = rawCommand.match(/https?:\/\/\S+/i);
    const userMatch = rawCommand.match(/@([a-zA-Z0-9._]+)/);
    return {
      handled: true,
      actionType: 'toggle_tiktok',
      payload: {
        open: !close,
        url: urlMatch?.[0] || (userMatch ? `https://www.tiktok.com/@${userMatch[1]}` : ''),
      },
      spokenResponse: close
        ? `Cerrando la ventana lateral de TikTok, ${salutation}.`
        : `Abriendo la ventana flotante lateral de TikTok junto a la esfera, ${salutation}.`,
    };
  }

  if (
    cmd.includes('noticias en la esfera') ||
    cmd.includes('partículas') ||
    cmd.includes('particulas') ||
    cmd.includes('divide la esfera') ||
    cmd.includes('últimas noticias') ||
    cmd.includes('ultimas noticias') ||
    cmd.includes('noticias de hoy')
  ) {
    const close = cmd.includes('une') || cmd.includes('unir') || cmd.includes('oculta') || cmd.includes('cierra');
    return {
      handled: true,
      actionType: 'toggle_news_sphere',
      payload: { split: !close },
      spokenResponse: close
        ? `Reintegrando las partículas de datos en la esfera central, ${salutation}.`
        : `Desplegando las partículas de noticias reales de hoy alrededor de la esfera, ${salutation}. Toque cualquiera para escuchar el informe completo.`,
    };
  }

  if (cmd.startsWith('busca en google') || cmd.startsWith('abre google')) {
    const query = rawCommand.replace(/busca en google|abre google/gi, '').trim() || 'Stark Industries';
    return {
      handled: true,
      actionType: 'media_search',
      payload: { platform: 'google', query },
      spokenResponse: `Abriendo búsqueda en Google sobre ${query}, ${salutation}.`,
    };
  }

  // 7. CALENDARIO / AGENDA / CITAS
  if (
    cmd.includes('calendario') ||
    cmd.includes('agenda') ||
    cmd.includes('cita') ||
    cmd.includes('reunión') ||
    cmd.includes('tengo hoy') ||
    cmd.includes('eventos')
  ) {
    if (
      cmd.includes('qué tengo') ||
      cmd.includes('lee') ||
      cmd.includes('cuáles son') ||
      cmd.includes('hoy') ||
      cmd.includes('mis citas') ||
      cmd.includes('reuniones')
    ) {
      const count = context.calendarEvents.length;
      if (count === 0) {
        return {
          handled: true,
          actionType: 'open_app',
          payload: { app: 'calendar' },
          spokenResponse: `No tiene citas pendientes registradas en su agenda para hoy, ${salutation}.`,
        };
      }

      const firstEvt = context.calendarEvents[0];
      const summary = `Tiene ${count} eventos en su agenda, ${salutation}. El próximo es: "${firstEvt.title}" a las ${firstEvt.time} en ${firstEvt.location}.`;

      return {
        handled: true,
        actionType: 'calendar_read',
        payload: { app: 'calendar' },
        spokenResponse: summary,
      };
    }

    if (cmd.includes('agenda') || cmd.includes('crea') || cmd.includes('programa') || cmd.includes('pon')) {
      const title =
        cmd.replace(/agenda|crea|programa|reunión|cita|en el calendario/gi, '').trim() ||
        'Reunión de Misión Stark';

      return {
        handled: true,
        actionType: 'calendar_create',
        payload: {
          title: title.charAt(0).toUpperCase() + title.slice(1),
          date: new Date().toISOString().split('T')[0],
          time: '16:00',
          location: 'Torre Stark',
          category: 'Misión',
        },
        spokenResponse: `Cita programada en su agenda: ${title}, ${salutation}.`,
      };
    }
  }

  // 8. CÁMARA Y VISIÓN
  if (
    cmd.includes('abre cámara') ||
    cmd.includes('abre la cámara') ||
    cmd.includes('abrir cámara') ||
    cmd.includes('activar cámara') ||
    cmd.includes('toma una foto') ||
    cmd.includes('sacar foto') ||
    cmd.includes('qué ves') ||
    cmd.includes('escanear')
  ) {
    return {
      handled: true,
      actionType: 'open_app',
      payload: { app: 'camera' },
      spokenResponse: `Cámara del dispositivo activada, ${salutation}.`,
    };
  }

  // 9. NOTAS Y MEMORIA
  if (
    cmd.includes('toma nota') ||
    cmd.includes('tomar nota') ||
    cmd.includes('guarda nota') ||
    cmd.includes('crea nota') ||
    cmd.includes('apunta') ||
    cmd.includes('recuerda que') ||
    cmd.includes('anota')
  ) {
    const noteContent =
      cmd.replace(/toma nota|tomar nota|apunta|recuerda que|anota|guarda nota|crea nota/gi, '').trim() ||
      'Registro rápido dictado por voz.';

    return {
      handled: true,
      actionType: 'note_create',
      payload: {
        title: 'Nota rápida de voz',
        content: noteContent.charAt(0).toUpperCase() + noteContent.slice(1),
        tags: ['Voz', 'Nota'],
      },
      spokenResponse: `Anotado y guardado en sus notas, ${salutation}.`,
    };
  }

  // 10. IMPORTAR CONTACTOS REALES DEL TELÉFONO / COMPARTIR NATIVO
  if (
    cmd.includes('importar contacto') ||
    cmd.includes('importa contacto') ||
    cmd.includes('mis contactos') ||
    cmd.includes('abrir contactos') ||
    cmd.includes('ver contactos') ||
    cmd === 'contactos'
  ) {
    return {
      handled: true,
      actionType: 'import_contacts',
      spokenResponse: `Abriendo el selector de contactos de su dispositivo, ${salutation}.`,
    };
  }

  if (cmd.startsWith('compartir') || cmd.startsWith('comparte')) {
    return {
      handled: true,
      actionType: 'share_text',
      spokenResponse: `Abriendo el menú nativo para compartir de su teléfono, ${salutation}.`,
    };
  }

  // 11. FONDO DINÁMICO (SOL / DÍA / NOCHE / ATARDECER)
  if (
    cmd.includes('cambia el fondo') ||
    cmd.includes('cambiar fondo') ||
    cmd.includes('modo sol') ||
    cmd.includes('modo día') ||
    cmd.includes('modo noche') ||
    cmd.includes('modo atardecer')
  ) {
    if (cmd.includes('sol') || cmd.includes('día')) {
      return {
        handled: true,
        actionType: 'set_wallpaper',
        payload: { mode: 'day' },
        spokenResponse: `Entorno diurno activado, ${salutation}.`,
      };
    }
    if (cmd.includes('noche') || cmd.includes('estelar')) {
      return {
        handled: true,
        actionType: 'set_wallpaper',
        payload: { mode: 'night' },
        spokenResponse: `Entorno nocturno activado, ${salutation}.`,
      };
    }
    if (cmd.includes('atardecer') || cmd.includes('sunset')) {
      return {
        handled: true,
        actionType: 'set_wallpaper',
        payload: { mode: 'sunset' },
        spokenResponse: `Ambiente de atardecer activado, ${salutation}.`,
      };
    }
  }

  // 12. HORA / ESTADO / BATERÍA REAL
  if (
    cmd === 'qué hora es' ||
    cmd.includes('la hora') ||
    cmd.includes('estado del teléfono') ||
    cmd.includes('diagnóstico') ||
    cmd.includes('cuánta batería') ||
    cmd.includes('nivel de batería')
  ) {
    const timeStr = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    const hasBat = typeof context.batteryLevel === 'number' && context.batteryLevel >= 0;
    const chargingTxt = context.batteryCharging ? ' (cargando)' : '';
    const batPhrase = hasBat
      ? `Batería real del dispositivo al ${context.batteryLevel}%${chargingTxt}`
      : 'Dispositivo vinculado y listo para operar';
    return {
      handled: true,
      spokenResponse: `Son las ${timeStr}, ${salutation}. ${batPhrase}; enlaces de IA y hardware activos.`,
    };
  }

  // 13. EXPORTAR HISTORIAL DE CHAT
  if (
    cmd.includes('exportar historial') ||
    cmd.includes('exporta el historial') ||
    cmd.includes('exporta historial') ||
    cmd.includes('guardar conversación') ||
    cmd.includes('guarda la conversación') ||
    cmd.includes('resumen del chat') ||
    cmd.includes('descargar historial')
  ) {
    return {
      handled: true,
      actionType: 'export_history',
      spokenResponse: `Con mucho gusto, ${salutation}. Exporto el resumen de nuestras conversaciones recientes como archivo de texto.`,
    };
  }

  // 14. VINCULAR TELÉFONO REAL / DESCARGAR / INSTALAR APP / APK
  if (
    cmd.includes('vincular teléfono') ||
    cmd.includes('vincular móvil') ||
    cmd.includes('conectar teléfono') ||
    cmd.includes('conectar móvil') ||
    cmd.includes('play store') ||
    cmd.includes('descargar app') ||
    cmd.includes('descargar la app') ||
    cmd.includes('descarga la app') ||
    cmd.includes('instalar app') ||
    cmd.includes('instalar la app') ||
    cmd.includes('instálala') ||
    /\bapk\b/i.test(rawCommand) ||
    /(?:descargar|descarga|instalar|instala|bajar|baja|tener|poner).*(?:aplicación|app).*(?:teléfono|móvil|celular|dispositivo|android|iphone)/i.test(
      rawCommand
    ) ||
    /(?:descargar|instalar|bajar)\s+(?:como\s+)?(?:una\s+)?(?:aplicación|app)\b/i.test(rawCommand)
  ) {
    return {
      handled: true,
      actionType: 'open_playstore',
      spokenResponse: `Abriendo el panel de descarga e instalación como aplicación para su teléfono, ${salutation}.`,
    };
  }

  // 14B. RECONOCIMIENTO FACIAL
  if (
    cmd.includes('escanea mi rostro') ||
    cmd.includes('escanear rostro') ||
    cmd.includes('reconocimiento facial') ||
    cmd.includes('registra mi cara') ||
    cmd.includes('registra mi rostro') ||
    cmd.includes('registrar rostro') ||
    cmd.includes('escanear cara') ||
    cmd.includes('identifícame') ||
    cmd.includes('identificame') ||
    cmd.includes('verificar rostro')
  ) {
    const isEnroll = cmd.includes('registra') || cmd.includes('registrar');
    return {
      handled: true,
      actionType: 'face_scan',
      payload: { mode: isEnroll ? 'enroll' : 'verify' },
      spokenResponse: isEnroll
        ? `Activando sensor óptico para registrar su rostro, ${salutation}.`
        : `Activando escáner facial biométrico, ${salutation}.`,
    };
  }

  // 14C. NOTIFICACIONES EN TIEMPO REAL DEL TELÉFONO
  if (
    cmd.includes('notificaci') ||
    cmd.includes('avisos del tel') ||
    cmd.includes('leer avisos') ||
    cmd.includes('analiza mis avisos') ||
    cmd.includes('tengo algún aviso') ||
    cmd.includes('tengo avisos')
  ) {
    const wantsBriefing =
      cmd.includes('lee') ||
      cmd.includes('leer') ||
      cmd.includes('analiza') ||
      cmd.includes('resumen') ||
      cmd.includes('qué hay') ||
      cmd.includes('que hay') ||
      cmd.includes('tengo');
    return {
      handled: true,
      actionType: 'read_notifications',
      payload: { analyze: wantsBriefing },
      spokenResponse: wantsBriefing
        ? `Revisando y analizando sus notificaciones reales del teléfono, ${salutation}.`
        : `Abriendo la bandeja de notificaciones en tiempo real de su teléfono, ${salutation}.`,
    };
  }

  // 14D. LECTURA, BÚSQUEDA Y ANÁLISIS REAL DE CORREOS EN GMAIL
  if (
    cmd.includes('gmail') ||
    cmd.includes('correo') ||
    cmd.includes('email') ||
    cmd.includes('e-mail') ||
    cmd.includes('bandeja de entrada') ||
    cmd.includes('estoy ignorando') ||
    cmd.includes('quién ignoro') ||
    cmd.includes('quien ignoro') ||
    cmd.includes('a qué personas') ||
    cmd.includes('a que personas') ||
    cmd.includes('sin responder')
  ) {
    const searchMatch = rawCommand.match(
      /(?:busca|buscar|encuentra|filtra)(?:\s+(?:en\s+gmail|correos?|emails?))?\s+(?:de|sobre|con)?\s*(.+)$/i
    );
    const extractedQuery = searchMatch
      ? searchMatch[1].replace(/en gmail|por favor/gi, '').trim()
      : '';
    if (extractedQuery && (cmd.includes('busca') || cmd.includes('encuentra') || cmd.includes('filtra'))) {
      return {
        handled: true,
        actionType: 'gmail_search',
        payload: { query: extractedQuery },
        spokenResponse: `Buscando correos reales sobre "${extractedQuery}" en su cuenta de Gmail, ${salutation}.`,
      };
    }

    return {
      handled: true,
      actionType: 'gmail_check',
      payload: { focusIgnored: cmd.includes('ignora') || cmd.includes('sin responder') },
      spokenResponse: `Analizando sus correos reales en Gmail para detectar mensajes importantes y personas esperando respuesta, ${salutation}.`,
    };
  }

  // 14. ABRIR APPS ESPECÍFICAS
  if (cmd.includes('abre') || cmd.includes('abrir') || cmd.includes('ir a')) {
    if (cmd.includes('permiso') || cmd.includes('seguridad')) {
      return {
        handled: true,
        actionType: 'open_app',
        payload: { app: 'permissions' },
        spokenResponse: `Mostrando la matriz de permisos y auditoría de accesos, ${salutation}.`,
      };
    }
    if (cmd.includes('biometría') || cmd.includes('voz')) {
      return {
        handled: true,
        actionType: 'open_app',
        payload: { app: 'biometrics' },
        spokenResponse: `Abriendo el panel de telemetría y biometría vocal, ${salutation}.`,
      };
    }
    if (cmd.includes('nota')) {
      return {
        handled: true,
        actionType: 'open_app',
        payload: { app: 'notes' },
        spokenResponse: `Abriendo sus notas personales, ${salutation}.`,
      };
    }
    if (cmd.includes('aviso') || cmd.includes('notificaci')) {
      return {
        handled: true,
        actionType: 'open_app',
        payload: { app: 'notifications' },
        spokenResponse: `Abriendo la bandeja de avisos del teléfono, ${salutation}.`,
      };
    }
    if (cmd.includes('correo') || cmd.includes('gmail')) {
      return {
        handled: true,
        actionType: 'open_app',
        payload: { app: 'gmail' },
        spokenResponse: `Abriendo su bandeja real de Gmail, ${salutation}.`,
      };
    }
    if (cmd.includes('foto') || cmd.includes('imagen') || cmd.includes('estudio') || cmd.includes('quitar fondo')) {
      return {
        handled: true,
        actionType: 'open_app',
        payload: { app: 'imageStudio' },
        spokenResponse: `Abriendo el Estudio de Fotos IA y Borrador de Fondo, ${salutation}.`,
      };
    }
  }

  // 15. AUTO-DIAGNÓSTICO, ANÁLISIS DE CÓDIGO Y AUTO-REPARACIÓN DE SERVIDOR Y VOZ
  if (
    cmd.includes('analiza tus errores') ||
    cmd.includes('analizar tus errores') ||
    cmd.includes('analiza tu código') ||
    cmd.includes('analiza tus códigos') ||
    cmd.includes('autodiagnóstico') ||
    cmd.includes('auto diagnóstico') ||
    cmd.includes('auto reparar') ||
    cmd.includes('autoreparar') ||
    cmd.includes('arréglate') ||
    cmd.includes('arreglate') ||
    cmd.includes('arregla el servidor') ||
    cmd.includes('repara el servidor') ||
    cmd.includes('repara tu voz') ||
    cmd.includes('arregla tu voz')
  ) {
    const autoHeal =
      cmd.includes('repara') ||
      cmd.includes('arregla') ||
      cmd.includes('arréglate') ||
      cmd.includes('soluciona');
    return {
      handled: true,
      actionType: 'open_diagnostics',
      payload: { autoHeal },
      spokenResponse: autoHeal
        ? `Iniciando protocolo de auto-reparación de código, servidor y voz ahora mismo, ${salutation}.`
        : `Abriendo el panel de auto-diagnóstico código por código y análisis de ventajas, ${salutation}.`,
    };
  }

  // 16. MENSAJERÍA EN SUPERPOSICIÓN IN-APP
  if (
    cmd.includes('superposición') ||
    cmd.includes('superposicion') ||
    cmd.includes('mensaje superpuesto')
  ) {
    return {
      handled: true,
      actionType: 'open_message_overlay',
      spokenResponse: `Abriendo la ventana superpuesta de mensajería dentro de J.A.R.V.I.S., ${salutation}.`,
    };
  }

  // Not handled locally -> forward immediately to Gemini 4 / Grok / Omni backend
  return {
    handled: false,
    spokenResponse: '',
  };
}
