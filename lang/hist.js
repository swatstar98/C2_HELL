/* Textos de interfaz de las campañas históricas (es/en; el resto de idiomas usa inglés). El contenido histórico de cada campaña vive en hist/. */
I18N.add('es', {
  'm.hist': 'Campañas históricas', 'h.title': 'CAMPAÑAS HISTÓRICAS', 'h.sub': 'Cada campaña es independiente: su época, su ejército y su historia. 24 misiones de unos 5 minutos que enseñan lo que ocurrió de verdad.',
  'h.soon': 'Próximamente: más conflictos históricos.', 'h.done': '{a}/{b} misiones · {s}/{t} ★', 'h.missions': 'Misiones superadas', 'h.arch': 'ARCHIVO HISTÓRICO', 'h.locked': 'Completa la misión anterior',
  'h.mission': 'MISIÓN {n}', 'h.sit': 'SITUACIÓN', 'h.obj': 'TU MISIÓN', 'h.enemy': 'Fuerzas enemigas previstas', 'h.newunit': 'NUEVO EN TU ARSENAL', 'h.start': '▶ COMENZAR MISIÓN', 'h.back': '← CAMPAÑA',
  'h.disc': 'Reconstrucción jugable: la situación y los hechos son históricos; las oleadas son representativas y las posiciones, aproximadas.', 'h.real': 'LO QUE OCURRIÓ REALMENTE', 'h.fact': 'SABÍAS QUE',
  'h.card': 'FICHA DESBLOQUEADA', 'h.next': '▶ SIGUIENTE MISIÓN', 'h.epi': '▶ EPÍLOGO', 'h.epiT': 'EPÍLOGO', 'h.timeline': 'CRONOLOGÍA', 'h.cards': 'FICHAS', 'h.cardLocked': 'Ficha bloqueada', 'h.gloss': 'GLOSARIO', 'h.radio': 'RADIO'
});
I18N.add('en', {
  'm.hist': 'Historical campaigns', 'h.title': 'HISTORICAL CAMPAIGNS', 'h.sub': 'Each campaign stands alone: its own era, army and story. 24 missions of about 5 minutes that teach what really happened.',
  'h.soon': 'Coming soon: more historical conflicts.', 'h.done': '{a}/{b} missions · {s}/{t} ★', 'h.missions': 'Missions completed', 'h.arch': 'HISTORICAL ARCHIVE', 'h.locked': 'Complete the previous mission',
  'h.mission': 'MISSION {n}', 'h.sit': 'SITUATION', 'h.obj': 'YOUR MISSION', 'h.enemy': 'Expected enemy forces', 'h.newunit': 'NEW IN YOUR ARSENAL', 'h.start': '▶ START MISSION', 'h.back': '← CAMPAIGN',
  'h.disc': 'Playable reconstruction: the situation and facts are historical; waves are representative and positions approximate.', 'h.real': 'WHAT REALLY HAPPENED', 'h.fact': 'DID YOU KNOW',
  'h.card': 'ARCHIVE CARD UNLOCKED', 'h.next': '▶ NEXT MISSION', 'h.epi': '▶ EPILOGUE', 'h.epiT': 'EPILOGUE', 'h.timeline': 'TIMELINE', 'h.cards': 'CARDS', 'h.cardLocked': 'Card locked', 'h.gloss': 'GLOSSARY', 'h.radio': 'RADIO'
});
I18N.add('es', {
  'h.cp': 'PUNTOS DE CAMPAÑA', 'h.cpu': 'pts', 'h.upg': 'MEJORAS DE CAMPAÑA', 'h.buy': 'COMPRAR CAMPAÑA · {p} (las {f} primeras misiones son gratis)',
  'st.camp.d': 'Campaña histórica de {n} misiones con archivo educativo y mejoras propias. Las {f} primeras misiones son gratis.',
  'st.full.d': 'Los 4 teatros extra (16 niveles), modo Sin fin, Reto diario y Misiones especiales. Las campañas históricas se compran aparte.'
});
I18N.add('en', {
  'h.cp': 'CAMPAIGN POINTS', 'h.cpu': 'pts', 'h.upg': 'CAMPAIGN UPGRADES', 'h.buy': 'BUY CAMPAIGN · {p} (first {f} missions are free)',
  'st.camp.d': 'Historical campaign of {n} missions with educational archive and its own upgrades. The first {f} missions are free.',
  'st.full.d': 'The 4 extra theaters (16 levels), Endless mode, Daily challenge and Special missions. Historical campaigns are sold separately.'
});
/* Traducciones del contenido histórico: C2_HTR(campaña, idioma, {'ruta|del|texto': 'traducción'}). Las rutas apuntan a los objetos {es,en} de window.C2_HIST[id]
 * (p. ej. 'missions|0|ctx', 'era|str|hint.sam'). Los archivos hist/<id>_<idioma>.js se cargan DESPUÉS de los datos de la campaña. */
window.C2_HTR = function (id, lang, map) {
  const K = (window.C2_HIST || {})[id]; if (!K) return;
  for (const path in map) {
    let o = K; const ps = path.split('|');
    for (const p of ps) { o = o && o[p]; }
    if (o && typeof o === 'object') o[lang] = map[path]; else if (window.console) console.warn('C2_HTR: ruta inexistente', id, lang, path);
  }
};
I18N.add('fr', {
  'm.hist': 'Campagnes historiques', 'h.title': 'CAMPAGNES HISTORIQUES', 'h.sub': 'Chaque campagne est indépendante : son époque, son armée et son histoire. 24 missions d\'environ 5 minutes qui montrent ce qui s\'est vraiment passé.',
  'h.soon': 'Bientôt : d\'autres conflits historiques.', 'h.done': '{a}/{b} missions · {s}/{t} ★', 'h.missions': 'Missions réussies', 'h.arch': 'ARCHIVES HISTORIQUES', 'h.locked': 'Terminez la mission précédente',
  'h.mission': 'MISSION {n}', 'h.sit': 'SITUATION', 'h.obj': 'VOTRE MISSION', 'h.enemy': 'Forces ennemies prévues', 'h.newunit': 'NOUVEAU DANS VOTRE ARSENAL', 'h.start': '▶ COMMENCER LA MISSION', 'h.back': '← CAMPAGNE',
  'h.disc': 'Reconstitution jouable : la situation et les faits sont historiques ; les vagues sont représentatives et les positions approximatives.', 'h.real': 'CE QUI S\'EST VRAIMENT PASSÉ', 'h.fact': 'LE SAVIEZ-VOUS',
  'h.card': 'FICHE DÉBLOQUÉE', 'h.next': '▶ MISSION SUIVANTE', 'h.epi': '▶ ÉPILOGUE', 'h.epiT': 'ÉPILOGUE', 'h.timeline': 'CHRONOLOGIE', 'h.cards': 'FICHES', 'h.cardLocked': 'Fiche verrouillée', 'h.gloss': 'GLOSSAIRE', 'h.radio': 'RADIO',
  'h.cp': 'POINTS DE CAMPAGNE', 'h.upg': 'AMÉLIORATIONS DE CAMPAGNE', 'h.buy': 'ACHETER LA CAMPAGNE · {p} (les {f} premières missions sont gratuites)',
  'st.camp.d': 'Campagne historique de {n} missions avec archives éducatives et ses propres améliorations. Les {f} premières missions sont gratuites.',
  'st.full.d': 'Les 4 théâtres supplémentaires (16 niveaux), le mode Sans fin, le Défi quotidien et les Missions spéciales. Les campagnes historiques se vendent séparément.'
});
I18N.add('de', {
  'm.hist': 'Historische Kampagnen', 'h.title': 'HISTORISCHE KAMPAGNEN', 'h.sub': 'Jede Kampagne ist eigenständig: ihre Epoche, ihre Armee, ihre Geschichte. 24 Missionen von etwa 5 Minuten, die zeigen, was wirklich geschah.',
  'h.soon': 'Demnächst: weitere historische Konflikte.', 'h.done': '{a}/{b} Missionen · {s}/{t} ★', 'h.missions': 'Abgeschlossene Missionen', 'h.arch': 'HISTORISCHES ARCHIV', 'h.locked': 'Schließe die vorherige Mission ab',
  'h.mission': 'MISSION {n}', 'h.sit': 'LAGE', 'h.obj': 'DEINE MISSION', 'h.enemy': 'Erwartete feindliche Kräfte', 'h.newunit': 'NEU IN DEINEM ARSENAL', 'h.start': '▶ MISSION STARTEN', 'h.back': '← KAMPAGNE',
  'h.disc': 'Spielbare Rekonstruktion: Lage und Fakten sind historisch; die Wellen sind repräsentativ und die Positionen ungefähr.', 'h.real': 'WAS WIRKLICH GESCHAH', 'h.fact': 'WUSSTEST DU',
  'h.card': 'KARTE FREIGESCHALTET', 'h.next': '▶ NÄCHSTE MISSION', 'h.epi': '▶ EPILOG', 'h.epiT': 'EPILOG', 'h.timeline': 'ZEITLEISTE', 'h.cards': 'KARTEN', 'h.cardLocked': 'Karte gesperrt', 'h.gloss': 'GLOSSAR', 'h.radio': 'FUNK',
  'h.cp': 'KAMPAGNENPUNKTE', 'h.upg': 'KAMPAGNEN-UPGRADES', 'h.buy': 'KAMPAGNE KAUFEN · {p} (die ersten {f} Missionen sind kostenlos)',
  'st.camp.d': 'Historische Kampagne mit {n} Missionen, lehrreichem Archiv und eigenen Upgrades. Die ersten {f} Missionen sind kostenlos.',
  'st.full.d': 'Die 4 zusätzlichen Schauplätze (16 Levels), Endlosmodus, Tägliche Herausforderung und Sondermissionen. Historische Kampagnen werden separat verkauft.'
});
I18N.add('pt', {
  'm.hist': 'Campanhas históricas', 'h.title': 'CAMPANHAS HISTÓRICAS', 'h.sub': 'Cada campanha é independente: sua época, seu exército e sua história. 24 missões de cerca de 5 minutos que mostram o que realmente aconteceu.',
  'h.soon': 'Em breve: mais conflitos históricos.', 'h.done': '{a}/{b} missões · {s}/{t} ★', 'h.missions': 'Missões concluídas', 'h.arch': 'ARQUIVO HISTÓRICO', 'h.locked': 'Conclua a missão anterior',
  'h.mission': 'MISSÃO {n}', 'h.sit': 'SITUAÇÃO', 'h.obj': 'SUA MISSÃO', 'h.enemy': 'Forças inimigas previstas', 'h.newunit': 'NOVO NO SEU ARSENAL', 'h.start': '▶ INICIAR MISSÃO', 'h.back': '← CAMPANHA',
  'h.disc': 'Reconstrução jogável: a situação e os fatos são históricos; as ondas são representativas e as posições, aproximadas.', 'h.real': 'O QUE REALMENTE ACONTECEU', 'h.fact': 'VOCÊ SABIA',
  'h.card': 'FICHA DESBLOQUEADA', 'h.next': '▶ PRÓXIMA MISSÃO', 'h.epi': '▶ EPÍLOGO', 'h.epiT': 'EPÍLOGO', 'h.timeline': 'CRONOLOGIA', 'h.cards': 'FICHAS', 'h.cardLocked': 'Ficha bloqueada', 'h.gloss': 'GLOSSÁRIO', 'h.radio': 'RÁDIO',
  'h.cp': 'PONTOS DE CAMPANHA', 'h.upg': 'MELHORIAS DA CAMPANHA', 'h.buy': 'COMPRAR CAMPANHA · {p} (as {f} primeiras missões são grátis)',
  'st.camp.d': 'Campanha histórica de {n} missões com arquivo educativo e melhorias próprias. As {f} primeiras missões são grátis.',
  'st.full.d': 'Os 4 teatros extras (16 níveis), modo Sem fim, Desafio diário e Missões especiais. As campanhas históricas são vendidas separadamente.'
});
I18N.add('es', {
  'goal.evac': 'EVACUACIÓN {p}%', 'goal.strike': 'AERÓDROMOS {a}/{b}', 'goal.ace': 'DERRIBOS AÉREOS {a}/{b}', 'goal.keep': '{n} {h}% (mín. {m}%)',
  'goal.b.evac': 'Mantén «{a}» sano (por encima del 70 %) hasta completar la evacuación.', 'goal.b.strike': 'Destruye al menos {n} aeródromos hostiles con ataques aéreos.',
  'goal.b.ace': 'Derriba al menos {n} aeronaves con tus propios aviones (no cuentan las baterías).', 'goal.b.keep': '«{a}» no puede bajar del {m} % de integridad.',
  'goal.fail.evac': 'Evacuación incompleta: el objetivo no se mantuvo a salvo.', 'goal.fail.strike': 'No se destruyeron suficientes aeródromos.', 'goal.fail.ace': 'No se lograron los derribos aéreos requeridos.', 'goal.fail.keep': 'El objetivo protegido sufrió demasiado daño.'
});
I18N.add('en', {
  'goal.evac': 'EVACUATION {p}%', 'goal.strike': 'AIRFIELDS {a}/{b}', 'goal.ace': 'AIR KILLS {a}/{b}', 'goal.keep': '{n} {h}% (min {m}%)',
  'goal.b.evac': 'Keep "{a}" healthy (above 70%) until the evacuation completes.', 'goal.b.strike': 'Destroy at least {n} hostile airfields with air strikes.',
  'goal.b.ace': 'Shoot down at least {n} aircraft with your own aircraft (batteries do not count).', 'goal.b.keep': '"{a}" must not drop below {m}% integrity.',
  'goal.fail.evac': 'Evacuation incomplete: the objective was not kept safe.', 'goal.fail.strike': 'Not enough airfields were destroyed.', 'goal.fail.ace': 'The required air kills were not achieved.', 'goal.fail.keep': 'The protected objective took too much damage.'
});
I18N.add('fr', {
  'goal.evac': 'ÉVACUATION {p} %', 'goal.strike': 'AÉRODROMES {a}/{b}', 'goal.ace': 'VICTOIRES AÉRIENNES {a}/{b}', 'goal.keep': '{n} {h} % (min. {m} %)',
  'goal.b.evac': 'Gardez «{a}» en bon état (au-dessus de 70 %) jusqu\'à la fin de l\'évacuation.', 'goal.b.strike': 'Détruisez au moins {n} aérodromes hostiles par des frappes aériennes.',
  'goal.b.ace': 'Abattez au moins {n} appareils avec vos propres avions (les batteries ne comptent pas).', 'goal.b.keep': '«{a}» ne doit pas descendre sous {m} % d\'intégrité.',
  'goal.fail.evac': 'Évacuation incomplète : l\'objectif n\'a pas été protégé.', 'goal.fail.strike': 'Pas assez d\'aérodromes détruits.', 'goal.fail.ace': 'Les victoires aériennes requises n\'ont pas été atteintes.', 'goal.fail.keep': 'L\'objectif protégé a subi trop de dégâts.'
});
I18N.add('de', {
  'goal.evac': 'EVAKUIERUNG {p} %', 'goal.strike': 'FLUGPLÄTZE {a}/{b}', 'goal.ace': 'LUFTSIEGE {a}/{b}', 'goal.keep': '{n} {h} % (min. {m} %)',
  'goal.b.evac': 'Halte «{a}» intakt (über 70 %), bis die Evakuierung abgeschlossen ist.', 'goal.b.strike': 'Zerstöre mindestens {n} feindliche Flugplätze durch Luftangriffe.',
  'goal.b.ace': 'Schieße mindestens {n} Flugzeuge mit deinen eigenen Maschinen ab (Batterien zählen nicht).', 'goal.b.keep': '«{a}» darf nicht unter {m} % Integrität fallen.',
  'goal.fail.evac': 'Evakuierung unvollständig: Das Ziel wurde nicht sicher gehalten.', 'goal.fail.strike': 'Nicht genug Flugplätze zerstört.', 'goal.fail.ace': 'Die geforderten Luftsiege wurden nicht erreicht.', 'goal.fail.keep': 'Das geschützte Ziel nahm zu viel Schaden.'
});
I18N.add('pt', {
  'goal.evac': 'EVACUAÇÃO {p}%', 'goal.strike': 'AERÓDROMOS {a}/{b}', 'goal.ace': 'ABATES AÉREOS {a}/{b}', 'goal.keep': '{n} {h}% (mín. {m}%)',
  'goal.b.evac': 'Mantenha «{a}» em bom estado (acima de 70%) até concluir a evacuação.', 'goal.b.strike': 'Destrua pelo menos {n} aeródromos hostis com ataques aéreos.',
  'goal.b.ace': 'Abata pelo menos {n} aeronaves com seus próprios aviões (as baterias não contam).', 'goal.b.keep': '«{a}» não pode cair abaixo de {m}% de integridade.',
  'goal.fail.evac': 'Evacuação incompleta: o objetivo não foi mantido a salvo.', 'goal.fail.strike': 'Aeródromos insuficientes destruídos.', 'goal.fail.ace': 'Os abates aéreos exigidos não foram alcançados.', 'goal.fail.keep': 'O objetivo protegido sofreu dano demais.'
});
I18N.add('es', { 'h.top': 'MEJOR PILOTO', 'h.lost': 'Perdidos', 'h.aces': 'TUS ASES', 'h.ace': 'AS', 'h.ribbons': 'CONDECORACIONES', 'h.ribNew': 'NUEVA CONDECORACIÓN', 'h.share': 'COMPARTIR INFORME' });
I18N.add('en', { 'h.top': 'TOP PILOT', 'h.lost': 'Lost', 'h.aces': 'YOUR ACES', 'h.ace': 'ACE', 'h.ribbons': 'DECORATIONS', 'h.ribNew': 'NEW DECORATION', 'h.share': 'SHARE REPORT' });
I18N.add('fr', { 'h.top': 'MEILLEUR PILOTE', 'h.lost': 'Perdus', 'h.aces': 'VOS AS', 'h.ace': 'AS', 'h.ribbons': 'DÉCORATIONS', 'h.ribNew': 'NOUVELLE DÉCORATION', 'h.share': 'PARTAGER LE RAPPORT' });
I18N.add('de', { 'h.top': 'BESTER PILOT', 'h.lost': 'Verloren', 'h.aces': 'DEINE ASSE', 'h.ace': 'ASS', 'h.ribbons': 'AUSZEICHNUNGEN', 'h.ribNew': 'NEUE AUSZEICHNUNG', 'h.share': 'BERICHT TEILEN' });
I18N.add('pt', { 'h.top': 'MELHOR PILOTO', 'h.lost': 'Perdidos', 'h.aces': 'SEUS ASES', 'h.ace': 'ÁS', 'h.ribbons': 'CONDECORAÇÕES', 'h.ribNew': 'NOVA CONDECORAÇÃO', 'h.share': 'COMPARTILHAR RELATÓRIO' });
I18N.add('es', {"rep.title": "REPORTAR UN ERROR", "rep.help": "Cuéntanos qué ha pasado. Se abrirá tu app de correo con el informe listo para enviar a nuestro equipo.", "rep.ph": "¿Qué ocurrió? ¿Qué esperabas que pasara?", "rep.what": "Datos técnicos que se adjuntan", "rep.send": "✉ ENVIAR POR CORREO", "rep.copy": "COPIAR INFORME", "rep.copied": "Informe copiado", "rep.data": "Datos técnicos"});
I18N.add('en', {"rep.title": "REPORT A BUG", "rep.help": "Tell us what happened. Your mail app will open with the report ready to send to our team.", "rep.ph": "What happened? What did you expect?", "rep.what": "Technical data attached", "rep.send": "✉ SEND BY EMAIL", "rep.copy": "COPY REPORT", "rep.copied": "Report copied", "rep.data": "Technical data"});
I18N.add('fr', {"rep.title": "SIGNALER UN BUG", "rep.help": "Dites-nous ce qui s’est passé. Votre application de messagerie s’ouvrira avec le rapport prêt à envoyer à notre équipe.", "rep.ph": "Que s’est-il passé ? Qu’attendiez-vous ?", "rep.what": "Données techniques jointes", "rep.send": "✉ ENVOYER PAR E-MAIL", "rep.copy": "COPIER LE RAPPORT", "rep.copied": "Rapport copié", "rep.data": "Données techniques"});
I18N.add('de', {"rep.title": "FEHLER MELDEN", "rep.help": "Erzähl uns, was passiert ist. Deine Mail-App öffnet sich mit dem fertigen Bericht für unser Team.", "rep.ph": "Was ist passiert? Was hast du erwartet?", "rep.what": "Mitgesendete technische Daten", "rep.send": "✉ PER E-MAIL SENDEN", "rep.copy": "BERICHT KOPIEREN", "rep.copied": "Bericht kopiert", "rep.data": "Technische Daten"});
I18N.add('pt', {"rep.title": "REPORTAR UM ERRO", "rep.help": "Conte o que aconteceu. O seu app de e-mail abrirá com o relatório pronto para enviar à nossa equipe.", "rep.ph": "O que aconteceu? O que você esperava?", "rep.what": "Dados técnicos anexados", "rep.send": "✉ ENVIAR POR E-MAIL", "rep.copy": "COPIAR RELATÓRIO", "rep.copied": "Relatório copiado", "rep.data": "Dados técnicos"});
I18N.add('es', {"cr.title": "CRÉDITOS", "cr.dev": "DISEÑO Y DESARROLLO", "cr.devT": "Roberto", "cr.sym": "SIMBOLOGÍA TÁCTICA", "cr.data": "MAPAS", "cr.pd": "dominio público", "cr.dataT": "Geografía simplificada para el juego.", "cr.hist": "CAMPAÑAS HISTÓRICAS", "cr.histT": "Textos originales con fines divulgativos. Las misiones son representativas, no un parte de guerra.", "cr.tech": "TECNOLOGÍA", "cr.techT": "Sin motores ni frameworks: web pura empaquetada con Capacitor.", "cr.contact": "CONTACTO Y ERRORES", "cr.privacy": "Política de privacidad", "cr.thanks": "Gracias por jugar. Si algo falla, usa «Reportar un error» en Ajustes."});
I18N.add('en', {"cr.title": "CREDITS", "cr.dev": "DESIGN & DEVELOPMENT", "cr.devT": "Roberto", "cr.sym": "TACTICAL SYMBOLOGY", "cr.data": "MAPS", "cr.pd": "public domain", "cr.dataT": "Geography simplified for gameplay.", "cr.hist": "HISTORICAL CAMPAIGNS", "cr.histT": "Original texts for educational purposes. Missions are representative, not an operational record.", "cr.tech": "TECHNOLOGY", "cr.techT": "No engines or frameworks: plain web packaged with Capacitor.", "cr.contact": "CONTACT & BUGS", "cr.privacy": "Privacy policy", "cr.thanks": "Thanks for playing. If something breaks, use “Report a bug” in Settings."});
I18N.add('fr', {"cr.title": "CRÉDITS", "cr.dev": "CONCEPTION ET DÉVELOPPEMENT", "cr.devT": "Roberto", "cr.sym": "SYMBOLOGIE TACTIQUE", "cr.data": "CARTES", "cr.pd": "domaine public", "cr.dataT": "Géographie simplifiée pour le jeu.", "cr.hist": "CAMPAGNES HISTORIQUES", "cr.histT": "Textes originaux à visée pédagogique. Les missions sont représentatives, pas un compte rendu militaire.", "cr.tech": "TECHNOLOGIE", "cr.techT": "Ni moteur ni framework : web pur empaqueté avec Capacitor.", "cr.contact": "CONTACT ET BUGS", "cr.privacy": "Politique de confidentialité", "cr.thanks": "Merci d’avoir joué. En cas de problème, utilisez « Signaler un bug » dans les Réglages."});
I18N.add('de', {"cr.title": "CREDITS", "cr.dev": "DESIGN UND ENTWICKLUNG", "cr.devT": "Roberto", "cr.sym": "TAKTISCHE SYMBOLIK", "cr.data": "KARTEN", "cr.pd": "gemeinfrei", "cr.dataT": "Für das Spiel vereinfachte Geografie.", "cr.hist": "HISTORISCHE KAMPAGNEN", "cr.histT": "Eigene Texte zu Bildungszwecken. Die Missionen sind repräsentativ, kein Einsatzprotokoll.", "cr.tech": "TECHNIK", "cr.techT": "Keine Engine, kein Framework: reines Web, mit Capacitor verpackt.", "cr.contact": "KONTAKT UND FEHLER", "cr.privacy": "Datenschutzerklärung", "cr.thanks": "Danke fürs Spielen. Wenn etwas nicht klappt, nutze „Fehler melden“ in den Einstellungen."});
I18N.add('pt', {"cr.title": "CRÉDITOS", "cr.dev": "DESIGN E DESENVOLVIMENTO", "cr.devT": "Roberto", "cr.sym": "SIMBOLOGIA TÁTICA", "cr.data": "MAPAS", "cr.pd": "domínio público", "cr.dataT": "Geografia simplificada para o jogo.", "cr.hist": "CAMPANHAS HISTÓRICAS", "cr.histT": "Textos originais com fins educativos. As missões são representativas, não um registro operacional.", "cr.tech": "TECNOLOGIA", "cr.techT": "Sem engines nem frameworks: web pura empacotada com Capacitor.", "cr.contact": "CONTATO E ERROS", "cr.privacy": "Política de privacidade", "cr.thanks": "Obrigado por jogar. Se algo falhar, use «Reportar um erro» em Definições."});
I18N.add('es', {"intro.tag": "MANDO DE DEFENSA AÉREA", "intro.skip": "TOCA PARA SALTAR"});
I18N.add('en', {"intro.tag": "AIR DEFENSE COMMAND", "intro.skip": "TAP TO SKIP"});
I18N.add('fr', {"intro.tag": "COMMANDEMENT DE DÉFENSE AÉRIENNE", "intro.skip": "TOUCHEZ POUR PASSER"});
I18N.add('de', {"intro.tag": "LUFTVERTEIDIGUNGSKOMMANDO", "intro.skip": "ANTIPPEN ZUM ÜBERSPRINGEN"});
I18N.add('pt', {"intro.tag": "COMANDO DE DEFESA AÉREA", "intro.skip": "TOQUE PARA PULAR"});
I18N.add('es', {"cr.music": "MÚSICA", "cr.musicT": "Instrumentos orquestales grabados (trompa, trompeta, cuerdas, flauta, percusión). Tema original de C2 HELL."});
I18N.add('en', {"cr.music": "MUSIC", "cr.musicT": "Recorded orchestral instruments (horn, trumpet, strings, flute, percussion). Original C2 HELL theme."});
I18N.add('fr', {"cr.music": "MUSIQUE", "cr.musicT": "Instruments d’orchestre enregistrés (cor, trompette, cordes, flûte, percussions). Thème original de C2 HELL."});
I18N.add('de', {"cr.music": "MUSIK", "cr.musicT": "Aufgenommene Orchesterinstrumente (Horn, Trompete, Streicher, Flöte, Schlagwerk). Originalthema von C2 HELL."});
I18N.add('pt', {"cr.music": "MÚSICA", "cr.musicT": "Instrumentos orquestrais gravados (trompa, trompete, cordas, flauta, percussão). Tema original de C2 HELL."});
/* Créditos de las fotos de época de los briefings (hist/korea_photos.js, fuentes en hist/img/SOURCES.md). */
I18N.add('es', { 'cr.photos': 'FOTOGRAFÍAS DE ÉPOCA', 'cr.photosT': 'Fuerza Aérea, Armada, Cuerpo de Marines y Ejército de EE. UU. (National Archives) y Australian War Memorial, vía Wikimedia Commons. Dominio público.' });
I18N.add('en', { 'cr.photos': 'PERIOD PHOTOGRAPHS', 'cr.photosT': 'US Air Force, Navy, Marine Corps and Army (National Archives) and the Australian War Memorial, via Wikimedia Commons. Public domain.' });
I18N.add('fr', { 'cr.photos': "PHOTOGRAPHIES D'ÉPOQUE", 'cr.photosT': "US Air Force, US Navy, US Marine Corps et US Army (National Archives) et Australian War Memorial, via Wikimedia Commons. Domaine public." });
I18N.add('de', { 'cr.photos': 'ZEITGENÖSSISCHE FOTOS', 'cr.photosT': 'US Air Force, Navy, Marine Corps und Army (National Archives) sowie Australian War Memorial, über Wikimedia Commons. Gemeinfrei.' });
I18N.add('pt', { 'cr.photos': 'FOTOGRAFIAS DE ÉPOCA', 'cr.photosT': 'Força Aérea, Marinha, Corpo de Fuzileiros e Exército dos EUA (National Archives) e Australian War Memorial, via Wikimedia Commons. Domínio público.' });

// Nombres de activos de Corea escritos en español en los datos de misión (pl.<NOMBRE> los traduce en el HUD y el briefing).
I18N.add('es', { 'pl.ESCOLTA': 'ESCOLTA', 'pl.TRANSPORTES': 'TRANSPORTES', 'pl.DEPÓSITO COMBUSTIBLE': 'DEPÓSITO COMBUSTIBLE', 'pl.SEÚL': 'SEÚL', 'pl.SEÚL K-16': 'SEÚL K-16' });
I18N.add('en', { 'pl.ESCOLTA': 'ESCORT', 'pl.TRANSPORTES': 'TRANSPORTS', 'pl.DEPÓSITO COMBUSTIBLE': 'FUEL DEPOT', 'pl.SEÚL': 'SEOUL', 'pl.SEÚL K-16': 'SEOUL K-16' });
I18N.add('fr', { 'pl.ESCOLTA': 'ESCORTE', 'pl.TRANSPORTES': 'TRANSPORTS', 'pl.DEPÓSITO COMBUSTIBLE': 'DÉPÔT DE CARBURANT', 'pl.SEÚL': 'SÉOUL', 'pl.SEÚL K-16': 'SÉOUL K-16' });
I18N.add('de', { 'pl.ESCOLTA': 'ESKORTE', 'pl.TRANSPORTES': 'TRANSPORTER', 'pl.DEPÓSITO COMBUSTIBLE': 'TREIBSTOFFDEPOT', 'pl.SEÚL': 'SEOUL', 'pl.SEÚL K-16': 'SEOUL K-16' });
I18N.add('pt', { 'pl.ESCOLTA': 'ESCOLTA', 'pl.TRANSPORTES': 'TRANSPORTES', 'pl.DEPÓSITO COMBUSTIBLE': 'DEPÓSITO DE COMBUSTÍVEL', 'pl.SEÚL': 'SEUL', 'pl.SEÚL K-16': 'SEUL K-16' });

/* Motor naval (naval_core.js) y campaña del Atlántico. El resto de idiomas usa inglés. */
I18N.add('es', {
  'm.naval': '⚓ Batalla del Atlántico', 'm.naval.sub': 'Campaña naval 1940-1945: gobierna escoltas y submarinos',
  'nv.noLand': 'Ahí hay tierra', 'nv.noZone': 'Demasiado lejos de tu formación', 'nv.prepOnly': 'Los refuerzos navales solo llegan antes de la operación', 'nv.placeHint': 'Toca el mar cerca de tu formación para desplegarlo.',
  'nv.fleet': 'FLOTA', 'nv.card': 'Casco {h} · vel. {v}', 'nv.c.dc': 'cargas', 'nv.c.torp': 'torpedos', 'nv.c.gun': 'cañón',
  'nv.contactSub': 'Contacto submarino, demora {d}', 'nv.contactShip': 'Buque enemigo a la vista, demora {d}', 'nv.bShip': 'BUQUE ENEMIGO', 'nv.bSunk': '{n} HUNDIDO', 'nv.bLost': 'HEMOS PERDIDO: {n}',
  'nv.sunkFoe': '{n} hundido', 'nv.sunkOwn': '{n} se ha hundido', 'nv.hitBy': '¡Torpedo! {n} alcanzado', 'nv.bombed': '{n} alcanzado desde el aire ({tag})', 'nv.forced': '{n} dañado: sale a la superficie', 'nv.dud': 'Torpedo defectuoso: no estalla',
  'nv.torpHit': 'Torpedo en el blanco: {n}', 'nv.torpOwn': '{u}: torpedos al agua contra {n}', 'nv.torpIn': '¡Estelas de torpedo hacia {n}!', 'nv.dcHit': '{u}: cargas en el blanco ({n})', 'nv.dcMiss': '{u}: cargas lanzadas, sin resultado', 'nv.dcOut': '{u}: sin cargas de profundidad', 'nv.dcNear': '{n}: cargas muy cerca',
  'nv.battOut': '{n}: baterías agotadas, emergiendo', 'nv.hfdf': 'HF/DF: transmisión de un submarino en la zona marcada', 'nv.attacking': '{u} → ataca a {n}', 'nv.airHit': '{a} alcanza a {n}', 'nv.airMiss': '{a} falla contra {n}',
  'nv.airHint': ' Toca un <b>buque o submarino</b> para atacarlo ({p}% base); en patrulla ataca por su cuenta.',
  'nv.scatter': 'DISPERSAR CONVOY', 'nv.scattered': 'CONVOY DISPERSO', 'nv.scatterLog': 'Convoy disperso: cada barco navega por su cuenta y la formación ya no se puede escoltar',
  'nv.g.convoy': 'MERCANTES {a} (mín. {b}) · {t}', 'nv.g.subs': 'SUBMARINOS {a}/{b} · {t}', 'nv.g.sink': 'HUNDIR {x} · {p}% · {t}', 'nv.g.cripple': 'INUTILIZAR {x} · {p}% · {t}',
  'goal.b.convoy': 'Al menos {n} mercantes deben llegar a salvo.', 'goal.b.subs': 'Hunde al menos {n} submarinos y salva como mínimo la mitad del convoy.', 'goal.b.sink': 'Hunde: {x}.', 'goal.b.cripple': 'Deja fuera de combate: {x}.',
  'goal.fail.convoy': 'Se han perdido demasiados barcos del convoy.', 'goal.fail.subs': 'Han escapado demasiados submarinos.', 'goal.fail.sink': 'Se acabó el tiempo: el objetivo sigue a flote.', 'goal.fail.cripple': 'Se acabó el tiempo: el objetivo sigue operativo.', 'goal.fail.escaped': 'El objetivo ha escapado.', 'goal.fail.fleet': 'No quedan buques a tu mando.',
  'nv.o.escort': 'en formación', 'nv.o.path': 'navegando', 'nv.o.hold': 'parado', 'nv.o.attack': 'ataca {n}', 'nv.d0': 'Superficie', 'nv.d1': 'Periscopio', 'nv.d2': 'Profundo',
  'nv.hull': 'casco {p}%', 'nv.dc': 'cargas {n}', 'nv.torp': 'torp. {n}', 'nv.batt': 'batería {p}%', 'nv.aa': 'AA {n}', 'nv.tapSea': 'toca el mar para enviarlo', 'nv.tapPrep': 'Toca el mar para recolocarlo',
  'nv.rejoin': 'Formación', 'nv.stop': 'Parar', 'nv.silent': 'Parar: silencio', 'nv.route': '+ Ruta', 'nv.sonarA': 'Sonar: activo', 'nv.sonarP': 'Sonar: escucha', 'nv.radar': 'Radar', 'nv.free': 'Fuego libre', 'nv.hold': 'Alto el fuego', 'nv.chase': 'Perseguir',
  'nv.a.merchant': 'Mercante', 'nv.a.airbase': 'Portaaviones', 'nv.carrierTip': 'Sus aviones están en la pestaña AIRE.', 'nv.f.sub0': 'Submarino', 'nv.f.sub1': 'Submarino sumergido', 'nv.f.raider': 'Gran buque de superficie', 'nv.f.escort': 'Escolta enemigo', 'nv.f.ship': 'Buque sin identificar', 'nv.f.lost': 'Contacto perdido', 'nv.f.tip': 'Selecciona un buque y toca este contacto para atacarlo.',
  'nv.how': 'Cómo se manda la flota', 'nv.howT': 'Toca un buque y luego el mar para enviarlo; toca un enemigo para atacarlo. «+ Ruta» encadena puntos. Sonar activo: más alcance, pero alerta al submarino. Los submarinos corren y cargan baterías en superficie, disparan desde superficie o periscopio y se esconden en profundidad. En PREPARACIÓN puedes recolocar tus buques y comprar refuerzos.',
  'nv.e.sunk': 'Buques enemigos hundidos', 'nv.e.lost': 'Buques propios y mercantes perdidos',
  'nv.t.escaped': 'Adelántate a su ruta en vez de perseguirlo por la popa, y frénalo con torpedos.', 'nv.t.dc': 'Repón las cargas de profundidad (↻) antes de que se agoten.', 'nv.t.screen': 'Reparte las escoltas por delante y a ambos costados del convoy: los submarinos entran por el hueco.', 'nv.t.sub': 'Si te oyen, baja a profundo y párate: el ruido de las hélices te delata.', 'nv.t.gen': 'Compra refuerzos en preparación y prueba otra colocación inicial.'
});
I18N.add('en', {
  'm.naval': '⚓ Battle of the Atlantic', 'm.naval.sub': 'Naval campaign 1940–1945: steer escorts and submarines',
  'nv.noLand': 'That is land', 'nv.noZone': 'Too far from your formation', 'nv.prepOnly': 'Naval reinforcements only arrive before the operation', 'nv.placeHint': 'Tap the sea near your formation to deploy it.',
  'nv.fleet': 'FLEET', 'nv.card': 'Hull {h} · speed {v}', 'nv.c.dc': 'depth ch.', 'nv.c.torp': 'torpedoes', 'nv.c.gun': 'guns',
  'nv.contactSub': 'Submarine contact, bearing {d}', 'nv.contactShip': 'Enemy ship sighted, bearing {d}', 'nv.bShip': 'ENEMY SHIP', 'nv.bSunk': '{n} SUNK', 'nv.bLost': 'WE HAVE LOST: {n}',
  'nv.sunkFoe': '{n} sunk', 'nv.sunkOwn': '{n} has gone down', 'nv.hitBy': 'Torpedo! {n} hit', 'nv.bombed': '{n} hit from the air ({tag})', 'nv.forced': '{n} damaged: forced to surface', 'nv.dud': 'Dud torpedo: no explosion',
  'nv.torpHit': 'Torpedo hit on {n}', 'nv.torpOwn': '{u}: torpedoes away at {n}', 'nv.torpIn': 'Torpedo tracks toward {n}!', 'nv.dcHit': '{u}: depth charges on target ({n})', 'nv.dcMiss': '{u}: depth charges away, no result', 'nv.dcOut': '{u}: out of depth charges', 'nv.dcNear': '{n}: depth charges very close',
  'nv.battOut': '{n}: batteries flat, surfacing', 'nv.hfdf': 'HF/DF: U-boat transmission in the marked area', 'nv.attacking': '{u} → attacking {n}', 'nv.airHit': '{a} hits {n}', 'nv.airMiss': '{a} misses {n}',
  'nv.airHint': ' Tap a <b>ship or submarine</b> to attack it ({p}% base); on patrol it attacks by itself.',
  'nv.scatter': 'SCATTER CONVOY', 'nv.scattered': 'CONVOY SCATTERED', 'nv.scatterLog': 'Convoy scattered: every ship sails alone and the formation can no longer be escorted',
  'nv.g.convoy': 'MERCHANTS {a} (min. {b}) · {t}', 'nv.g.subs': 'U-BOATS {a}/{b} · {t}', 'nv.g.sink': 'SINK {x} · {p}% · {t}', 'nv.g.cripple': 'CRIPPLE {x} · {p}% · {t}',
  'goal.b.convoy': 'At least {n} merchant ships must get through.', 'goal.b.subs': 'Sink at least {n} U-boats and keep at least half the convoy afloat.', 'goal.b.sink': 'Sink: {x}.', 'goal.b.cripple': 'Cripple: {x}.',
  'goal.fail.convoy': 'Too many ships of the convoy were lost.', 'goal.fail.subs': 'Too many U-boats got away.', 'goal.fail.sink': 'Out of time: the target is still afloat.', 'goal.fail.cripple': 'Out of time: the target is still operational.', 'goal.fail.escaped': 'The target has escaped.', 'goal.fail.fleet': 'You have no ships left to command.',
  'nv.o.escort': 'in formation', 'nv.o.path': 'under way', 'nv.o.hold': 'stopped', 'nv.o.attack': 'attacking {n}', 'nv.d0': 'Surface', 'nv.d1': 'Periscope', 'nv.d2': 'Deep',
  'nv.hull': 'hull {p}%', 'nv.dc': 'DC {n}', 'nv.torp': 'torp. {n}', 'nv.batt': 'battery {p}%', 'nv.aa': 'AA {n}', 'nv.tapSea': 'tap the sea to send it', 'nv.tapPrep': 'Tap the sea to reposition it',
  'nv.rejoin': 'Formation', 'nv.stop': 'Stop', 'nv.silent': 'Stop: silent', 'nv.route': '+ Route', 'nv.sonarA': 'Sonar: active', 'nv.sonarP': 'Sonar: passive', 'nv.radar': 'Radar', 'nv.free': 'Weapons free', 'nv.hold': 'Hold fire', 'nv.chase': 'Pursue',
  'nv.a.merchant': 'Merchant ship', 'nv.a.airbase': 'Aircraft carrier', 'nv.carrierTip': 'Her aircraft are in the AIR tab.', 'nv.f.sub0': 'Submarine', 'nv.f.sub1': 'Submerged submarine', 'nv.f.raider': 'Large surface ship', 'nv.f.escort': 'Enemy escort', 'nv.f.ship': 'Unidentified ship', 'nv.f.lost': 'Contact lost', 'nv.f.tip': 'Select a ship, then tap this contact to attack it.',
  'nv.how': 'How to command the fleet', 'nv.howT': 'Tap a ship, then the sea to send it; tap an enemy to attack it. "+ Route" chains waypoints. Active sonar reaches farther but alerts the submarine. Submarines run fast and recharge on the surface, fire from the surface or periscope depth, and hide when deep. During PREPARATION you can reposition your ships and buy reinforcements.',
  'nv.e.sunk': 'Enemy vessels sunk', 'nv.e.lost': 'Own and merchant ships lost',
  'nv.t.escaped': 'Get ahead of its route instead of chasing from astern, and slow it with torpedoes.', 'nv.t.dc': 'Replenish depth charges (↻) before they run out.', 'nv.t.screen': 'Spread your escorts ahead and on both sides of the convoy: U-boats come in through the gap.', 'nv.t.sub': 'If they hear you, go deep and stop: propeller noise gives you away.', 'nv.t.gen': 'Buy reinforcements in preparation and try a different starting layout.'
});

/* Lección naval (TUTORIAL_STEPS.naval). El resto de idiomas usa inglés. */
I18N.add('es', {
  'nt.title': '4 · MANDO NAVAL',
  'nt.desc': 'Gobierna una corbeta y un submarino: rutas, sonar, cargas y torpedos. Disponible en cualquier momento.',
  'nt.replay': '🎓 Lección naval',
  'nt.offer.t': '¿PRIMERA VEZ EN LA MAR?',
  'nt.offer.d': 'Aquí mandas buques y submarinos, no baterías. Una lección guiada de unos tres minutos te enseña a moverlos, usar el sonar y atacar.',
  'nt.offer.go': 'EMPEZAR LA LECCIÓN',
  'nt.offer.no': 'IR A LA CAMPAÑA',
  'nt.intro.t': 'TU ESCOLTA',
  'nt.intro.d': 'Cada círculo azul es un buque tuyo y las siluetas pequeñas son los mercantes del convoy. La media figura es un submarino. Aquí los blancos son de prácticas: no pueden hacerte daño.',
  'nt.start.t': 'SAL A LA MAR',
  'nt.start.d': 'En las misiones, antes de empezar puedes recolocar tus buques y comprar refuerzos. Ahora pulsa INICIAR.',
  'nt.sel.t': 'SELECCIONA LA CORBETA',
  'nt.sel.d': 'Toca el buque marcado. También puedes tocar su ficha, abajo.',
  'nt.move.t': 'ENVÍALA A UN PUNTO',
  'nt.move.d': 'Con el buque seleccionado, toca el mar en el punto marcado.',
  'nt.route.t': 'AÑADE OTRO PUNTO',
  'nt.route.d': 'Pulsa «+ Ruta» y después toca el segundo punto. El buque los recorrerá en orden.',
  'nt.form.t': 'VUELVE CON EL CONVOY',
  'nt.form.d': 'Pulsa «Formación». El buque recupera su puesto y acompaña al convoy sin más órdenes.',
  'nt.screen.t': 'CIERRA EL PASO',
  'nt.screen.d': 'Un submarino ha usado la radio dentro del círculo. Coloca la corbeta entre él y los mercantes: toca el punto marcado.',
  'nt.go.t': 'EN CAMINO',
  'nt.go.d': 'La corbeta navega hacia su nueva posición.',
  'nt.sonar.t': 'ENCIENDE EL SONAR ACTIVO',
  'nt.sonar.d': 'En escucha oyes poco, pero nadie te oye. En activo llegas más lejos, aunque el submarino lo nota. Pulsa «Sonar: escucha» para cambiarlo.',
  'nt.ping.t': 'BUSCANDO',
  'nt.ping.d': 'El pulso recorre el agua. Un submarino en superficie no sale en el sonar: para eso están los serviolas y el radar.',
  'nt.hunt.t': '¡CONTACTO!',
  'nt.hunt.d': 'Con la corbeta seleccionada, toca el contacto para atacarlo.',
  'nt.kill.t': 'CARGAS DE PROFUNDIDAD',
  'nt.kill.d': 'La corbeta se acerca y lanza sola al pasar por encima. Tras cada explosión pierdes el contacto un momento. En misión, vigila cuántas cargas te quedan.',
  'nt.scatter.t': 'PROTEGE EL CONVOY',
  'nt.scatter.d': 'Contra submarinos, mantén el convoy unido y las escoltas delante y a los lados. Contra un gran buque de superficie, toca un mercante y pulsa DISPERSAR CONVOY. No tiene vuelta atrás.',
  'nt.sub.t': 'AHORA, EL SUBMARINO',
  'nt.sub.d': 'Un buque enemigo cruza por el este. Selecciona tu submarino.',
  'nt.depth.t': 'COTA PERISCÓPICA',
  'nt.depth.d': 'En superficie eres rápido y cargas la batería, pero te ven. Pulsa «Periscopio».',
  'nt.ambush.t': 'PREPARA LA EMBOSCADA',
  'nt.ambush.d': 'No persigas: adelántate. Toca el punto marcado, junto a la ruta del enemigo.',
  'nt.go2.t': 'ACERCÁNDOTE',
  'nt.go2.d': 'Sumergido vas despacio y gastas batería.',
  'nt.silent.t': 'SILENCIO',
  'nt.silent.d': 'El ruido de las hélices te delata. Pulsa «Parar: silencio».',
  'nt.aim.t': 'ELIGE EL BLANCO',
  'nt.aim.d': 'Con el submarino seleccionado, toca el buque enemigo.',
  'nt.fire.t': 'PERMISO PARA DISPARAR',
  'nt.fire.d': 'Tu submarino está en «Alto el fuego». Púlsalo para pasar a «Fuego libre» y lanzará cuando tenga el blanco a tiro.',
  'nt.hit.t': 'TORPEDOS AL AGUA',
  'nt.hit.d': 'Los torpedos tardan en llegar y a veces fallan. Desde periscopio o superficie se puede disparar; desde profundo, no.',
  'nt.dive.t': '¡ESCAPA!',
  'nt.dive.d': 'Tras disparar, las escoltas te buscarán. Pulsa «Profundo».',
  'nt.end.t': 'LISTO PARA EL ATLÁNTICO',
  'nt.end.d': 'Recuerda: sube a superficie para recargar la batería y repón las cargas de las escoltas con ↻. Puedes repetir esta lección desde la campaña o el menú de lecciones.'
});
I18N.add('en', {
  'nt.title': '4 · NAVAL COMMAND',
  'nt.desc': 'Command a corvette and a submarine: routes, sonar, depth charges and torpedoes. Available at any time.',
  'nt.replay': '🎓 Naval lesson',
  'nt.offer.t': 'FIRST TIME AT SEA?',
  'nt.offer.d': 'Here you command ships and submarines, not batteries. A guided lesson of about three minutes shows you how to steer them, use sonar and attack.',
  'nt.offer.go': 'START THE LESSON',
  'nt.offer.no': 'GO TO THE CAMPAIGN',
  'nt.intro.t': 'YOUR ESCORT',
  'nt.intro.d': 'Each blue circle is one of your ships and the small hulls are the convoy\'s merchant ships. The half shape is a submarine. The targets here are for practice: they cannot hurt you.',
  'nt.start.t': 'PUT TO SEA',
  'nt.start.d': 'In missions, before starting, you can reposition your ships and buy reinforcements. Now press START.',
  'nt.sel.t': 'SELECT THE CORVETTE',
  'nt.sel.d': 'Tap the highlighted ship. You can also tap its card below.',
  'nt.move.t': 'SEND IT SOMEWHERE',
  'nt.move.d': 'With the ship selected, tap the sea at the highlighted point.',
  'nt.route.t': 'ADD A SECOND POINT',
  'nt.route.d': 'Press "+ Route", then tap the second point. The ship will visit them in order.',
  'nt.form.t': 'BACK TO THE CONVOY',
  'nt.form.d': 'Press "Formation". The ship returns to its station and stays with the convoy without further orders.',
  'nt.screen.t': 'BLOCK THE WAY',
  'nt.screen.d': 'A submarine has used its radio inside the circle. Put the corvette between it and the merchant ships: tap the highlighted point.',
  'nt.go.t': 'UNDER WAY',
  'nt.go.d': 'The corvette is heading for its new position.',
  'nt.sonar.t': 'SWITCH TO ACTIVE SONAR',
  'nt.sonar.d': 'Passive sonar hears little, but nobody hears you. Active reaches farther, though the submarine notices. Press "Sonar: passive" to switch.',
  'nt.ping.t': 'SEARCHING',
  'nt.ping.d': 'The pulse travels through the water. A surfaced submarine does not show on sonar: lookouts and radar are for that.',
  'nt.hunt.t': 'CONTACT!',
  'nt.hunt.d': 'With the corvette selected, tap the contact to attack it.',
  'nt.kill.t': 'DEPTH CHARGES',
  'nt.kill.d': 'The corvette closes in and attacks by itself as it passes overhead. After each blast you lose contact for a moment. In missions, watch how many charges are left.',
  'nt.scatter.t': 'PROTECT THE CONVOY',
  'nt.scatter.d': 'Against submarines, keep the convoy together with escorts ahead and on both sides. Against a large surface ship, tap a merchant ship and press SCATTER CONVOY. It cannot be undone.',
  'nt.sub.t': 'NOW, THE SUBMARINE',
  'nt.sub.d': 'An enemy ship is passing to the east. Select your submarine.',
  'nt.depth.t': 'PERISCOPE DEPTH',
  'nt.depth.d': 'On the surface you are fast and recharge the battery, but you can be seen. Press "Periscope".',
  'nt.ambush.t': 'SET THE AMBUSH',
  'nt.ambush.d': 'Do not chase: get ahead. Tap the highlighted point, beside the enemy\'s route.',
  'nt.go2.t': 'CLOSING IN',
  'nt.go2.d': 'Submerged, you are slow and use up the battery.',
  'nt.silent.t': 'SILENCE',
  'nt.silent.d': 'Propeller noise gives you away. Press "Stop: silent".',
  'nt.aim.t': 'CHOOSE THE TARGET',
  'nt.aim.d': 'With the submarine selected, tap the enemy ship.',
  'nt.fire.t': 'PERMISSION TO FIRE',
  'nt.fire.d': 'Your submarine is on "Hold fire". Press it to switch to "Weapons free" and it will launch once the target is in range.',
  'nt.hit.t': 'TORPEDOES AWAY',
  'nt.hit.d': 'Torpedoes take time to arrive and sometimes miss. You can fire from periscope depth or the surface, but not when deep.',
  'nt.dive.t': 'ESCAPE!',
  'nt.dive.d': 'After you fire, the escorts will come looking. Press "Deep".',
  'nt.end.t': 'READY FOR THE ATLANTIC',
  'nt.end.d': 'Remember: surface to recharge the battery, and replenish your escorts\' depth charges with ↻. You can replay this lesson from the campaign or the lessons menu.'
});
