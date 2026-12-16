// Leitfragen: ein Geländer für Beschreibungen, Geschichte und Lore. Nichts davon ist Pflicht, leere Felder stehen nirgends herum.
/** Die Seite für lange Texte. Sie steht nur in der Akte, nie auf der Karte am Tisch. */
export const LANG = 'Ausführlich';

/** Je Art: [Name des Feldes, Frage im leeren Feld, Leitfragen] */
export const THEMEN = {
  ort: [
    ['Beschreibung', 'Wie ist es hier? So lang, wie du willst.', ['Was fällt als Erstes auf, wenn man ankommt?', 'Wie klingt, riecht und fühlt es sich an, bei Tag und bei Nacht?', 'Wie liegt der Ort im Gelände, und wie kommt man hin?', 'Was ist hier anders als an jedem anderen Ort?']],
    ['Geschichte', 'Wie wurde der Ort zu dem, was er ist?', ['Wer hat ihn gegründet oder gebaut, und wozu?', 'Welches Ereignis hat ihn am stärksten verändert?', 'Was war hier früher, wovon man noch Spuren sieht?', 'Worüber spricht hier niemand gern?']],
    ['Aufbau und Bauweise', 'Wie ist der Ort gebaut und gegliedert?', ['Welche Viertel, Stockwerke oder Bereiche gibt es?', 'Woraus ist gebaut, und in welchem Zustand ist es?', 'Was schützt den Ort, und wo ist die Lücke?', 'Was ist das höchste, älteste oder hässlichste Bauwerk?']],
    ['Leute und Alltag', 'Wer lebt hier, und wie sieht ein normaler Tag aus?', ['Wie viele leben hier, und wovon?', 'Wer hat es gut, wer nicht, und woran sieht man das?', 'Wie begegnet man Fremden?', 'Was isst, feiert und fürchtet man?']],
    ['Wer hat das Sagen', 'Wer entscheidet offiziell, wer wirklich?', ['Wer regiert, und wodurch?', 'Wer zieht daneben die Fäden?', 'Was ist verboten, und wie wird gestraft?', 'Welche Gruppen streiten um Einfluss?']],
    ['Handel und Besonderes', 'Was gibt es hier, was es anderswo nicht gibt?', ['Was wird hier hergestellt oder angebaut?', 'Was fehlt und muss von außen kommen?', 'Weshalb würde jemand extra herkommen?', 'Was liegt im Boden, im Wald, im Wasser?']],
    ['Gerüchte', 'Was erzählt man sich?', ['Was erzählt der Wirt nach dem dritten Krug?', 'Welches Gerücht ist wahr, welches falsch, welches halb wahr?', 'Wem nützt es, dass man das glaubt?']],
  ],
  person: [
    ['Aussehen', 'Wie sieht die Person aus?', ['Was sieht man zuerst, was erst beim zweiten Blick?', 'Wie alt wirkt sie, wie hält und bewegt sie sich?', 'Was trägt sie immer bei sich?', 'Welche Spur hat das Leben an ihr hinterlassen?']],
    ['Wesen', 'Wie ist die Person?', ['Was schätzt man an ihr, was hält man nur schwer aus?', 'Wie ist sie, wenn niemand zusieht?', 'Was bringt sie zum Lachen, was zur Weißglut?', 'Wofür würde sie alles riskieren?']],
    ['Vorgeschichte', 'Woher kommt sie, was hat sie geprägt?', ['Wo und bei wem ist sie aufgewachsen?', 'Welcher Tag hat ihr Leben in zwei Hälften geteilt?', 'Wie kam sie zu dem, was sie heute tut?', 'Wen hat sie verloren, verraten oder zurückgelassen?']],
    ['Angst und Schwäche', 'Womit kann man sie treffen?', ['Wovor hat sie Angst, und gibt sie es zu?', 'Welcher Versuchung gibt sie nach?', 'Was darf auf keinen Fall herauskommen?']],
    ['Alter und Herkunft', 'Alter, Volk, Familie, Stand', ['Wie alt ist sie, und wo ist sie geboren?', 'Zu welchem Volk, welcher Familie, welchem Stand gehört sie?', 'Woran glaubt sie?', 'Was besitzt sie, was schuldet sie?']],
    ['Typische Sätze', 'Was würde sie genau so sagen?', ['Wie begrüßt sie jemanden?', 'Was sagt sie, wenn sie lügt?', 'Was sagt sie, wenn man sie in die Enge treibt?']],
  ],
  fraktion: [
    ['Beschreibung', 'Wer sind sie, und wie treten sie auf?', ['Wofür stehen sie, in ihren eigenen Worten?', 'Wie reden andere über sie?', 'Wer tritt bei, und warum geht kaum jemand wieder?']],
    ['Geschichte', 'Wie sind sie entstanden?', ['Wer hat sie gegründet, und gegen wen oder was?', 'Was war ihr größter Sieg, was ihre tiefste Schande?', 'Wie weit sind sie von der Gründungsidee entfernt?']],
    ['Aufbau und Ränge', 'Wer steht über wem?', ['Wer führt, und wer wäre gern an der Reihe?', 'Welche Ränge gibt es, und wie steigt man auf?', 'Wie kommen Befehle und Nachrichten an?', 'Wie viele sind es, und womit können sie drohen?']],
    ['Erkennungszeichen', 'Woran erkennt man sie?', ['Welches Zeichen, welche Farbe, welcher Gruß?', 'Woran erkennen sie sich heimlich?', 'Wo treffen sie sich?']],
  ],
  plot: [['Vorgeschichte', 'Was ist geschehen, bevor es losgeht?', ['Wer hat das angestoßen, und warum gerade jetzt?', 'Was haben alle Beteiligten übersehen?', 'Welche Wahrheit kennt nur eine Seite?']]],
  lore: [
    ['Text', 'Hier ist Platz für alles. So lang, wie du willst.', []],
    ['Folgen bis heute', 'Woran merkt man das heute noch?', ['Wo stößt die Gruppe im Alltag darauf?', 'Wer verdient daran, wer leidet darunter?', 'Welcher Ort oder Brauch wäre ohne das anders?']],
    ['Wer davon weiß', 'Wer kennt die Wahrheit, wer nur die Legende?', ['Wen kann die Gruppe fragen?', 'Wo steht es geschrieben?', 'Wer will, dass es vergessen bleibt?']],
  ],
  geschichte: [
    ['Ursache', 'Wie kam es dazu?', ['Wer wollte was, und wer stand im Weg?', 'Was war der letzte Anlass?', 'Wer hätte es verhindern können?']],
    ['Verlauf', 'Was geschah der Reihe nach?', ['Womit begann es, was war der Wendepunkt, wie endete es?', 'Wer war dabei, wer hat überlebt?', 'Welcher Ort sieht seitdem anders aus?']],
    ['Folgen bis heute', 'Was ist davon geblieben?', ['Wer hat gewonnen, wer verloren?', 'Welche Narbe, welches Denkmal, welches Verbot erinnert daran?', 'Wer lebt noch, der es gesehen hat?', 'Wofür will sich jemand noch rächen?']],
  ],
};

/** Lore hat Sorten. Zu jeder gehört ein eigener Satz Fragen, zugleich der Leitfaden für eine neue Welt. */
export const SORTEN = {
  Grundlagen: ['Was muss jeder wissen, der in dieser Welt lebt?', 'Was ist hier anders als in einer gewöhnlichen Fantasywelt?', 'Welche Stimmung soll die Welt haben?', 'Wovor haben alle Angst, worauf hoffen alle?'],
  'Glaube und Mythos': ['Wie ist die Welt entstanden, und wer erzählt es anders?', 'Wen betet man an, und antwortet jemand?', 'Was geschieht nach dem Tod?', 'Wer spricht für die Götter, und was hat er davon?'],
  'Volk und Kultur': ['Was eint dieses Volk: Herkunft, Sprache, Schicksal?', 'Was gilt als Ehre, was als Schande?', 'Wie heißen die Leute, wie kleiden sie sich, was essen sie?', 'Mit wem liegen sie im Streit, und seit wann?'],
  'Brauch und Fest': ['Was wird getan, wann und von wem?', 'Wie hat es angefangen, und weiß das noch jemand?', 'Was passiert, wenn man es bricht?', 'Was könnte an diesem Tag schiefgehen?'],
  'Magie und Naturgesetz': ['Was ist möglich, was nie?', 'Was kostet es, und wer bezahlt?', 'Wer darf es, wer tut es trotzdem?', 'Was hält das einfache Volk davon?'],
  Legende: ['Wer erzählt sie, und wem?', 'Welcher Kern daran ist wahr?', 'Was wurde dazugedichtet, und warum?', 'Wohin führt sie, wenn man ihr folgt?'],
};
export const MAN_ERZAEHLT = ['Wie klingt die Geschichte am Feuer?', 'Welche zwei Fassungen widersprechen sich?', 'Was lässt jeder weg?'];
export const WAS_STIMMT = ['Was ist wirklich passiert?', 'Wer hat die Wahrheit verändert, und wozu?', 'Was würde sich ändern, wenn es alle wüssten?'];

export const leitfragen = (art, felder, k) => {
  if (k === 'seite:Was man erzählt') return MAN_ERZAEHLT;
  if (k === 'seite:Was stimmt') return WAS_STIMMT;
  const name = k.startsWith(`teil:${LANG}/`) ? k.slice(LANG.length + 6) : '';
  if (art === 'lore' && name === 'Text') return SORTEN[felder.unterart] ?? SORTEN.Grundlagen;
  return THEMEN[art]?.find(([n]) => n === name)?.[2] ?? [];
};
