# Knitting Pattern Helper – ohjeet Claude Codelle

## Mikä tämä on
Neulekaavioiden seuranta- ja (tulevaisuudessa) suunnittelutyökalu. Tekijä Minna Purkunen on kokenut neuloja, joten neulontaan liittyvät tiedot tulevat häneltä. Kysy, jos neulontakäytäntö on epäselvä, äläkä arvaa.

## Tekninen rakenne
Kaksi välilehteä: **Neulo** (valmiin kaavion seuranta) ja **Suunnittele** (laskin ja kaavioeditori). Otsikon valitsin **Neulonta / Virkkaus** (`technique`) vaihtaa tekstit; välilehtiä ei tuplata tekniikoille.

```
index.html          HTML-rakenne (ei tyylejä eikä skriptejä)
css/styles.css      kaikki tyylit
js/i18n.js          I18N-sanakirja (FI + EN), t(), kielivalinta
js/technique.js     Neulonta / Virkkaus -valitsin (`technique`, muisti selaimessa)
js/tracker.js       Neulo: lataus, rajaus, seuranta, näppäinkomennot
js/tracker-session.js  Neulo: muisti (kuva, rajaus, nykyinen kerros) IndexedDB:ssä
js/tracker-radial.js   Neulo: keskeltä ulospäin -seuranta (ympyrä/neliö, kerrosrajat, SVG-korostus)
js/tracker-runs.js     Neulo: silmukkamäärät värijaksoittain aktiivisella kerroksella
js/tracker-colors.js   Neulo: ladatun kaaviokuvan ruutujen värit jaksojen laskentaan (automaattinen tai valittu värimäärä, epävarmat merkitään)
js/calculator.js    Suunnittele: älykäs laskin
js/editor.js        Suunnittele: kaavioeditori (canvas, värit, maalaus, täyttö, kumoa)
js/editor-view.js   Suunnittele: editorin zoom, siirto ja näkyvän osan piirto
js/color-list.js    Suunnittele: kaavion värit ja langat (määrä, värikoodi, silmukat, nimi, lanka)
js/chart-file.js    kaavion automaattinen tallennus selaimeen, vienti/tuonti (.json) ja PNG
js/editor-track.js  Suunnittele → Neulo: editorin kaavio kuvaksi ja suoraan seurantaan ilman rajausta
js/quantize.js      kuva → ruudukko ja muutama väri (Lab, k-means), puhtaita funktioita
js/chart-rules.js   värisäännöt: värejä / kerros, langanjuoksut, irtoruutujen siistintä, validateChart()
js/image-chart.js   Suunnittele: kuvasta kaavioksi (lataus, rajaus, asetukset, esikatselu)
js/app.js           välilehdet ja käynnistys (ladataan viimeisenä)
```

- Vanilla JS tavallisina `<script>`-tiedostoina (ei moduuleja, ei frameworkeja, ei build-vaihetta). Tiedostot jakavat globaalit muuttujat, joten latausjärjestys `index.html`:ssä on tärkeä.
- Uusi iso osa saa oman tiedostonsa `js/`-kansioon.
- Neulon seurantatila on `trackMode` (`grid` ruudukko / `radial` keskeltä ulospäin). Säteittäisessä tilassa geometria on `radialGeom` (`cx, cy, r` kuvan osuuksina, `bounds` = kerrosrajat osuuksina r:stä); kerros 1 on keskimmäinen. Tallennuksessa `mode`, `shape`, `radial`, `radialDraft`; puuttuva `mode` tulkitaan ruudukoksi.
- Ruudukkoseuranta alkaa aina funktiolla `enterGridTracking(opts)` (kuva `imageDataUrl`, rajaus, kerrokset, silmukat). `trackSource` on `file` (ladattu kuva, rajataan) tai `editor` (ei rajausta, "Rajaa uudelleen" piilossa); `trackConstruction` (`round` / `flat`) ohjaa lukusuunnan nuolta (`updateReadDir`). Sessiossa kentät `source` ja `construction`; puuttuva arvo = `file` / `round`.
- Editorista tulleessa seurannassa on `trackRunData` (`cols, rows, cells, palette`), josta `tracker-runs.js` laskee värijaksot (`rowRuns`) ja piirtää luvut korostetun kerroksen päälle. Sessiossa `runData` (pakattu `packRunData`, luku `unpackRunData`); ladatuilla kuvilla `null`, koska `readImageRuns()` lukee värit kuvasta aina uudelleen (`fromImage`, `unsure`). Sessioon tallentuu vain valittu värimäärä `runColors` (0 = automaattinen).
- Editorin data: `editor.cells[kerros * silmukat + silmukka]`, jossa silmukka 0 on **oikeanpuoleisin** ja kerros 0 **alin**. Piirrettäessä koordinaatit käännetään.
- Editorin ruudut voivat olla suorakulmaisia: `editor.cellAspect` on ruudun korkeus / leveys (oletus 1, johdetaan neuletiheydestä: silmukkaa / kerrosta per 10 cm). Piirrä ja osoita ruudut `cellHeight(cs)`-funktion kautta, älä oleta neliötä.
- Editorin canvas on vain näkyvän alueen kokoinen (`js/editor-view.js`). Muunna osoittimen paikka `cellAt(e)`- tai `chartPoint()`-funktiolla, älä canvasin koosta. `drawEditor()` = koko tai kaavio muuttui, `renderEditorView()` = pelkkä uudelleenpiirto. Zoom ei tallennu kaaviotiedostoon.
- Kuvasta kaavioksi: silmukkamäärä annetaan, ja kerrosmäärä lasketaan rajauksen muodosta ja laskimen tiheydestä, jotta kuva ei veny. Tekniikan oletusrajat ovat `CHART_RULES`-taulukossa. Tulos avataan editoriin `loadChart()`-funktiolla.
- Paletti on `editor.palette` (`[{hex, name, yarn}]`, 2–36 väriä; `yarn` = vapaa teksti, lanka ja värinumero). `PALETTE` on vain oletuspaletti. Käytä `paletteLabel(i)` värin nimeen.
- `editor.technique` (`knit` / `crochet`) ja `editor.construction` (`round` suljettuna / `flat` tasona) kuuluvat kaavioon ja tallentuvat tiedostoon.
- Kaaviotiedoston muoto on kuvattu `js/chart-file.js`:n alussa (nyt versio 3, versiot 1 ja 2 luetaan edelleen). Jos muoto muuttuu, nosta `version`-numeroa ja pidä vanhojen tiedostojen avaus toimivana.
- Julkaisu: Netlify julkaisee `main`-haaran automaattisesti, ja jokaisesta PR:stä tulee Deploy Preview.

## Neulontakäytännöt (tärkeät)
- Kaaviota luetaan oletuksena **alhaalta ylös** ja **oikealta vasemmalle**. Numerointi noudattaa samaa.
- Kaavioissa on yleensä kaksi väriä: pohjaväri ja kontrastiväri.
- Neuletiheys ilmoitetaan muodossa silmukkaa / 10 cm ja kerrosta / 10 cm.
- Kirjoneule ja palmikot joustavat vähemmän kuin sileä neulos.

## Työtapa
- Jokainen muutos tehdään omassa haarassa (`feature/...` tai `fix/...`) ja yhdistetään pull requestin kautta.
- Yksi ominaisuus kerrallaan. Viittaa issueen commit-viestissä (esim. `Closes #1`).
- Ennen kuin ilmoitat valmiiksi: testaa, että seuranta-tila toimii yhä (kuvan lataus → rajaus → neulominen).
- Tarkista myös, ettei sivulle synny vaakavieritystä (puhelin ~375 px ja leveä näyttö), ja että molemmat kielet toimivat.
- Uudet tekstit lisätään `I18N`-sanakirjaan molemmille kielille, ei suoraan HTML:ään. Jos teksti on eri virkkauksessa, lisää virkkausversio samannimisellä avaimella ja päätteellä `_crochet` (esim. `startKnitting_crochet`); `t()` valitsee sen kun `technique === 'crochet'`. Neutraali teksti (esim. *kerros*, *lukusuunta*) ei tarvitse versiota.
- Käyttöliittymä on kaksikielinen (FI / EN). Suomenkielinen termistö: *kerros* (ei rivi), *suljettuna / tasona*, *kuviokerta*.
