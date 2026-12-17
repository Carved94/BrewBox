// Namen für Leute, die erst am Tisch entstehen. Allgemeine Vornamen und Nachnamen, nichts davon gehört zu einer Kampagne.
export const NAMEN = {
  'Östlich': {
    w: 'Agata Branka Danuta Dorota Elka Halina Irenka Jadwiga Jolana Katinka Ludmila Magda Milena Nadja Olena Petra Radka Slavka Tamara Vesna Wanda Zofia Zora Ilona',
    m: 'Andrej Bogdan Boris Dragan Emil Gregor Goran Jakub Janek Karel Kasper Lazar Marek Miklas Milan Oleg Pavel Radomir Stanek Tomasz Vasil Viktor Wojtek Zoltan',
    n: 'Baranek Bielak Cerny Dorwan Drozd Grabik Horvat Jelinek Kolar Kowal Krawetz Lipnik Malin Novotny Orlik Petrow Rybak Sokol Stepan Tarnik Urbanek Wilk Zeman Zubrin',
  },
  Nordisch: {
    w: 'Alma Astrid Birte Dagny Eldrid Freya Gerda Gunhild Helga Hilla Inga Jorun Karin Liv Magna Ragna Runa Sigrid Solveig Svea Thora Tilda Unn Ylva',
    m: 'Arne Bjarne Dag Egil Einar Finn Gorm Halvar Harald Henning Ivar Jarl Ketil Knut Leif Magnus Oddvar Olaf Ragnar Rurik Sten Sven Torben Ulf',
    n: 'Aschenfurt Birkholm Bruun Dahl Eisvold Falkner Grimsen Haraldson Holmgard Klippe Krogmann Lund Moor Nordby Rabenstrand Sandvik Skagen Steensen Strand Thorsen Torf Varg Vinter Westby',
  },
  Alltäglich: {
    w: 'Adele Berta Christa Dora Edda Elsbeth Frieda Greta Hanna Hedwig Ida Josefa Klara Lene Lotte Marga Martha Nele Ottilie Paula Rosa Trude Ursel Walburga',
    m: 'Albrecht Anton Bertram Conrad Dietmar Eckart Emmerich Ferdinand Friedel Gerold Hannes Heinrich Hubert Jobst Kaspar Konrad Lorenz Ludwig Matthes Oswin Rupert Ulrich Valentin Wendelin',
    n: 'Ackermann Binder Brandt Drechsler Eichinger Färber Fassbinder Gerber Hagedorn Huber Kessler Köhler Krüger Lindner Mohr Nagel Pfeifer Rauch Sattler Schreiner Stolz Töpfer Wagner Ziegler',
  },
  Fremdartig: {
    w: 'Aelin Brisa Caelith Daera Elowen Fiala Ilyra Isolde Kaelis Lirien Maelis Nerys Oriel Phaedra Quilla Rhosyn Saoirse Sylva Tamsin Thessaly Una Vaelis Wren Yselda',
    m: 'Aldric Baelor Caius Corvin Darian Eamon Fenris Galen Hadrian Ithan Jorah Kael Lucan Merrik Nereus Orin Perrin Quill Rowan Soren Tavian Ulric Varis Zephir',
    n: 'Aschwind Dornblatt Dunkelbach Ebenfels Fernquell Glimmerstein Graumantel Hellmoos Immergrün Kaltwasser Mondglas Nebelgrund Rabenfeder Regenbach Rotdorn Schattenhain Silberzweig Sternfall Sturmkind Tiefental Wachtelwald Weidengrund Wintermeer Zwielicht',
  },
};
const zieh = (liste, n) => { const l = liste.split(' '), aus = []; while (aus.length < n && l.length) aus.push(l.splice(Math.floor(Math.random() * l.length), 1)[0]); return aus; };
/** Drei Frauen- und drei Männernamen. `vergeben` ist Text, in dem kein Vorschlag vorkommen darf, damit niemand zweimal denselben Namen trägt. */
export function vorschlaege(art, vergeben = '') {
  const { w, m, n } = NAMEN[art] ?? NAMEN['Östlich'], frei = (l) => l.split(' ').filter((x) => !vergeben.includes(x)).join(' '), nach = zieh(frei(n), 6);
  return [...zieh(frei(w), 3), ...zieh(frei(m), 3)].map((v, i) => [v, nach[i]].filter(Boolean).join(' '));
}
