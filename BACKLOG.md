# Backlog

Ominaisuudet toteutusjärjestyksessä. Jokaisesta tehdään oma GitHub Issue ja oma haara (`feature/...`, `fix/...` tai `refactor/...`). Valmiit: älykäs laskin (#1, #8, #11), kaavioeditori (#2, #19), tallennus (#20, #24), välilehdet (#13), kielivalinta (#6), Neulo-muisti (#27), Neulonta / Virkkaus -valitsin (#41), editorista seurantaan (#5), editorin zoom (#4, osa) ja kuvasta kaavioksi (#29, MVP).

## Päätökset

**Tekniikat:** neulonta ja virkkaus (tapestry crochet) samassa ruudukko- ja pikselöintimoottorissa. Tekniikka valitaan alussa. Virkkauksessa 1 ruutu = 1 kiinteä silmukka (ks), ja tiheys mitataan samoin (s ja krs / 10 cm).

**Työtapa:** suljettuna ympäri tai tasona edestakaisin. Kaavio luetaan aina alhaalta ylös.
- Suljettuna: kaikki kerrokset oikealta vasemmalle.
- Tasona: parittomat kerrokset oikealta vasemmalle, parilliset vasemmalta oikealle.

**Värisäännöt** (kaikki säädettäviä):

| | Kirjoneule | Tapestry crochet |
|---|---|---|
| Värejä / kerros, oletus | 2 (säädettävä, esim. 3) | 4 (säädettävä) |
| Langanjuoksuvaroitus | kyllä, oletus yli 5 silmukkaa | ei |

Langanjuoksu = yhtenäinen samanvärinen jakso, jonka ylitse toinen lanka kulkee takana.

**Siistintä kaikille tekniikoille:** "poista yksittäiset irtonaiset pikselit". Ruutu, jonka yhtenäinen värialue on enintään N ruutua (oletus 1, säädettävä), saa ympäröivän enemmistövärin.

**Langat:** yksi langanvahvuus / juoksevuus koko työlle. Jokaisella värillä oma nimi ja värikoodi.

**Menekki:** kokonaismenekki ja arvio väreittäin silmukkamäärien suhteessa. Pohjana tilkun paino (g / silmukka). Tilkku mitataan samalla tekniikalla ja samoilla väreillä, jolloin mukana kulkevan langan kulutus on luvussa mukana. Varmuusvara säädettävä (oletus 10 %).

**Tiheysmittaus kuvasta:** napauttamalla, ei automaattista silmukoiden tunnistusta. Mittakaava viivaimesta (5 cm, 10 cm tai oma väli) tai maksukortista (85,6 × 53,98 mm).

**Testitapaus:** virkattu kassi/tilkku, jossa säteilymerkki- ja silmäaihe.

## Tietomalli

Editorin tila saa uudet kentät:

```
technique:     'knit' | 'crochet'
construction:  'round' | 'flat'          // oletus 'round'
cellAspect:    ruudun korkeus / leveys = stPer10 / rowPer10
palette:       [{ hex, name }]           // dynaaminen, 2–36 väriä
```

`chart-file.js` v2 lukee v1:n ja v2:n ja kirjoittaa v2:n. v1 saa oletuspaletin, suhteen 1, `knit` ja `round`. Ruutusuhde johdetaan aina tiheydestä, ei kovakoodata.

## Uudet tiedostot

```
js/tracker-radial.js  keskeltä ulospäin -seuranta (kalibrointi, piirto, rajojen veto)
js/gauge.js           tilkku → 10 cm, ruutusuhde, tavoitekoko, menekki (puhtaita funktioita)
js/quantize.js        pienennys ruudukoksi, värikvantisointi (Lab), lähimmän värin haku
js/chart-rules.js     värit / kerros, langanjuoksut, irtopikselien siistintä, validateChart()
js/image-chart.js     Kuvasta kaavioksi -osion käyttöliittymä
js/stitch-preview.js  pinnan esikatselu todellisilla mittasuhteilla
js/gauge-photo.js     tiheysmittaus kuvasta
js/rect-select.js     yleinen vedettävä rajausruutu (kuvan rajaus, myöhemmin seuranta)
```

## Tiedonkulku (kuvasta kaavioksi)

```
laskin / tilkku → gauge {stPer10, rowPer10, technique, construction, yarn}
   ↓ cols, rows, cellAspect
kuva → rajaus (fyysinen suhde cols·leveys : rows·korkeus)
     → pienennys cols×rows-ruudukkoksi → kvantisointi N väriin
     → värisääntö / kerros → siistintä → esikatselu + varoitukset
   ↓
editor.cells (silmukka 0 oikealla, kerros 0 alhaalla)
   ↓
PNG (chartToPngBlob) + lasketut rajaus-% → seuranta
```

## Vaiheet

### 0. Paletti, ruutusuhde ja tiedosto v2 (#36) — `refactor/paletti-ja-ruutusuhde`
Ei näkyviä muutoksia. Dynaaminen paletti, `cellAspect`, `technique`, `construction`, kaaviotiedosto v2 taaksepäin yhteensopivasti.

### 1. Keskeltä ulospäin virkattavan kaavion seuranta (#37) — `feature/pyorean-kaavion-seuranta`
Valmiin virkkauskaaviokuvan (isoäidinneliö, pyöreä motiivi) seuranta renkaina keskeltä ulospäin. Valinta kuvan latauksessa: **Ruudukko** tai **Keskeltä ulospäin** (ympyrä / neliö). Kalibrointi: keskipiste, uloin reuna, kerrosten määrä ja vedettävät kerrosrajat. Aktiivinen kerros korostuu renkaana, muut himmennetään. Muisti `tracker-session.js`:ssä. Vain seuranta. Vapaamuotoinen symbolieditori ja amigurumit jäävät pois.

Riippumaton vaiheesta 0, joten sen voi tehdä heti.

### 2. Editorista neulomaan / virkkaamaan (#5) — `feature/editori-neulomaan`
- Nappi "Neulo / Virkkaa tämä" editorissa. Ei rajausta.
- `startKnitting()`:sta eriytetään funktio, joka ottaa kuvan, rajauksen, kerrosmäärän ja silmukkamäärän parametreina.
- Seurantaan lukusuunnan nuoli: tasona vaihtuu joka toinen kerros, suljettuna aina oikealta vasemmalle.

### 3. Editorin zoom (#4, osa) — `feature/editorin-zoom`
Kuvasta syntyvät kaaviot voivat olla jopa 300 × 300 ruutua, ja nykyinen pienin ruutu on 8 px. Zoom ja siirto ilman sivun vaakavieritystä. "Käännä näkymä" jää #4:ään.

### 3b. Värijaksojen silmukkamäärät seurannassa (#47) — `feature/varijaksot`
Aktiivisen kerroksen päälle silmukkamäärät värijaksoittain (esim. 2, 1, 5, 1, 3), kuten Rowflow'ssa. Säästää ruutujen laskemisen kirjoneuleessa ja tapestry-virkkauksessa.
- Luvut lukusuunnassa (oikealta vasemmalle, tasona parilliset kerrokset toisin päin), jakson väri luvun taustalla.
- Päälle/pois, muistetaan selaimeen. Pitkä jakso (oletus yli 5) merkitään. Vain ruudukkoseuranta.
- Ensin editorista tulleet kaaviot (tarkka laskenta, kaavion data sessioon), sitten ladatut kuvat (väri ruudun keskeltä rajauksen avulla; epävarma, joten korjausmahdollisuus tai varoitus).

### 4. Mallitilkku ja langat — `feature/mallitilkku-ja-langat`
- Tekniikka- ja työtapavalinta laskimeen.
- Mallitilkun syöttö: mitattu leveys ja korkeus (cm) + silmukat ja kerrokset → 10 cm tiheys.
- Yksi langanvahvuus (kategoria tai m / 100 g), puikko- tai koukkukoko. Ohjeelliset tiheydet haetaan julkisesta lähteestä ja merkitään ohjeellisiksi.
- Tulokset `gauge`-tilaan, josta muut osat lukevat.

### 5. Kuvasta kaavioksi, MVP (#29) — `feature/kuvasta-kaavioksi`
- Kuvan lataus, rajaus ja kuvasuhde fyysisten mittojen mukaan.
- Silmukka- ja kerrosmäärä laskimesta tai käsin.
- Värien määrä 2–12 (kvantisointi Lab-avaruudessa).
- Värisääntö / kerros ja langanjuoksuvaroitus (tekniikan oletusrajat, säädettävät).
- Siistintä: irtopikselien poisto.
- Esikatselu ennen luontia. Varoitus, jos silmukkamäärä on liian pieni yksityiskohdille tai säännöt rikkoutuvat.
- Tulos aukeaa editoriin. Neulonta ja virkkaus toimivat.
- Tehty ennen vaihetta 4: ruudun muoto tulee laskimen tiheydestä. Rajaus on omassa tiedostossaan `js/image-chart.js`, ei `js/rect-select.js`:ssä.

### 6. Sääntötarkistus editorissa — `feature/editorin-saantotarkistus`
`validateChart()` myös käsin muokatulle kaaviolle: korostaa kerrokset, joissa on liikaa värejä tai liian pitkiä langanjuoksuja.

### 7. Paletti ja langat (#29, osa) — `feature/paletti-ja-langat`
Tehty (`feature/varilista`): värilista, jossa värien määrä, koodit, silmukat sekä kentät värin nimelle ja langalle. Jäljellä: värien vaihto omiksi lankaväreiksi, värien yhdistäminen, "korvaa väri kaikkialta", pipetti.

### 8. Menekkiarvio — `feature/menekkiarvio`
Tilkun paino ja silmukkamäärä → g / silmukka. Tulos: kokonaismenekki grammoina ja metreinä sekä arvio väreittäin.

### 9. Tiheys kuvasta — `feature/tiheys-kuvasta`
Kuva tilkusta viivaimen tai maksukortin vieressä. Mittakaava ja silmukat napauttamalla, zoom ja siirto kuvassa. Tulos laskimeen. Kuva otetaan suoraan ylhäältä, jotta perspektiivi ei vääristä.

### 10. Pinnan esikatselu (#22) — `feature/pinnan-esikatselu`
Neule- tai virkkauspinta todellisilla ruudun mittasuhteilla. Neulonnalle ja virkkaukselle omat silmukkapiirrokset.

### 11. Vienti — `feature/vienti`
PNG-vienti värien selitteellä (nimet, värikoodit, menekki).

## Pienemmät
- Rajaus puhelimella (#26), toiston esikatselu (#3), "käännä näkymä" (#4), ohje-nappi (#7).

## Huomiot
- Jokaisessa PR:ssä testataan seuranta (kuva → rajaus → neulominen), 375 px ilman vaakavieritystä ja molemmat kielet.
- Uudet tekstit `I18N`-sanakirjaan FI ja EN.
- `rect-select.js`: seurannan kalibrointi siirretään siihen vasta, kun kuvan rajaus on testattu. Seurantaa ei rikota ohimennen.
