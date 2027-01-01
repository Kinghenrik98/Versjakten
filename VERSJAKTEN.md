# Versjakten – överlämning

Svenskt dagligt bibelversspel (inspirerat av Versle). Byggt av Henrik Harknäs med Claude.
Mål: öka ungas intresse för hela Bibeln. Ev. intäkter ska gå till mission (Pingstkyrkan Katrineholm).

## Länkar
- Spelet: https://kinghenrik98.github.io/Versjakten/
- Betan (tillbaka sedan 2026-12-15): https://kinghenrik98.github.io/Versjakten/beta/ – nytt byggs och testas där först. Sparar inga poäng (se 2026-12-15).
- Admin: https://kinghenrik98.github.io/Versjakten/admin/ (känner igen admin-profilen på telefonen, annars personlig kod)
- Repo: github.com/Kinghenrik98/Versjakten (GitHub Pages från `main`)
- Databas: Supabase-projekt `qccrlaxzfiddgfsxozim` (SQL körs i Supabase → SQL Editor; Henrik är inloggad i sin Chrome på datorn
  och på mobilen – direktlänk: https://supabase.com/dashboard/project/qccrlaxzfiddgfsxozim/sql/new)

## Filer i repot
- `index.html` – vanliga versionen (byggd) + webbappfiler i roten: `manifest.json` (från `src/pwa/manifest_main.json`), `sw.js`, ikoner
- `beta/index.html` – betan (byggd, `IS_BETA` = true) + `beta/manifest.json`, `sw.js`, ikoner
- `admin/index.html` – adminsidan (byggd)
- `src/` – källkod:
  - `beta_template.html` – EN mall för både vanlig och beta. Flaggan `IS_BETA` styr skillnader.
  - `admin_template.html` – adminsidan
  - `tk.js` – ⚔️ Tidernas krig (eget actionspel, läggs in i mallen på platsen `__TK__` av `build_beta.py`)
  - `torn.js` – 🧱 Babels torn (eget actionspel, läggs in på raden `__TORN__` direkt efter `__TK__`; topplistan i `torn.sql`)
  - `tab_head.js` / `tab.css` / `tab.js` – 📱 surfplatta/iPad (2027-01-01): skalningen i `<head>` (`__TABHEAD__`), layouten sist i stilmallen (`/*__TABCSS__*/`), rityta och Måla-bild i skriptet (`__TABJS__`). Flaggan `TAB9` står överst i `tab_head.js`.
  - `build_beta.py` – bygger `main_index.html` (`IS_BETA` false), `beta_index.html` (`IS_BETA` true, sedan 2026-12-15) och `admin_index.html`
  - `data.json` – 66 böcker, verser per kapitel (`counts`), 426 verser (Svenska Folkbibeln 2015, SFB15) + `notes` (kort rad per vers)
  - `pwa/` – manifest, service worker, ikoner (kopieras till `beta/` och roten; roten får `manifest_main.json` som `manifest.json`)
  - `notify_function.ts` – källkoden till Supabase Edge Function `notify` (deployad via dashboarden)
  - `*.sql` – alla databasändringar i den ordning de kördes (se nedan)
  - `template.html` / `build.py` – den allra första versionen (används inte längre)

### Bygga och publicera
```
cd src
python3 build_beta.py https://qccrlaxzfiddgfsxozim.supabase.co <publishable-nyckel>
cp beta_index.html ../beta/index.html    # betan (sedan 2026-12-15) – nytt går hit först
cp barn_index.html ../barn/index.html    # barnsidan (sedan 2026-12-22) – alltid tillsammans med betan
cp main_index.html ../index.html        # bara när Henrik sagt att något ska ut i vanliga
cp pwa/* ../beta/                        # om webbappfilerna ändrats (+ till roten, manifest_main.json → ../manifest.json)
cp admin_index.html ../admin/index.html
git commit -am "..." && git push
```
Publishable-nyckeln finns i de byggda html-filerna (den är publik, inte hemlig).
Pages tar ~1 minut att uppdatera. **Sedan 2026-12-15: betan är tillbaka – bygg nytt bakom `IS_BETA`, kopiera bara `beta_index.html` och rör inte `../index.html` förrän Henrik säger till.** (2026-12-08–14 gick allt direkt ut i vanliga.)
OBS: `data.json` byggs in i båda versionerna – vanliga får nya texter först när `main_index.html` kopieras ut.
Arbetssätt för nya saker: bygg bakom `IS_BETA`; när Henrik säger "lansera på riktiga" byts villkoret mot en egen flagga
(t.ex. `NEWCMP`, `NEWHOME`, `NEWDUEL`, `NEWAPP`, `PUSHTIME`) som är `true` i båda.
Kräver en ändring ny SQL/Edge Function: kör den i Supabase INNAN sidan publiceras (annars går RPC-anrop sönder).
Har Henrik inte datorn igång kan han köra SQL:en från mobilen: öppna rå-filen på raw.githubusercontent.com, kopiera allt,
radera det som står i SQL Editor, klistra in, Run.
SQL kan testas utan att spara: kör ett `do $$ … raise exception 'TESTRESULTAT …' $$` – allt rullas tillbaka.

## Spelet
- 1 dagsvers för alla (sedan 2026-12-01, `DAYN=1`). Grupper: samma dagsvers + 4 extra (vers 2–3 = gamla dagsverserna, sparas
  fortfarande i `beta_scores` runda 2–3; vers 4–5 i `group_scores`). START_DAY = 2026-10-14, tidszon Stockholm.
  Vers-index = (dagnr·3 + runda) mod antal verser (`ROUNDS=3` styr bara indexet). Sverige-/församlingslistor räknar
  bara runda 1 från och med `DAYN_FROM`=2026-12-01 (äldre dagar räknas som förut).
- Gissa bok + kapitel:vers (4 siffror), 5 försök. Färger som Wordle, pil tidigare/senare.
- Poäng (alla verser sedan 2026-12-01): 80/50/40/30/20 på försök 1–5. Ej klarat: 8 (rätt bok+kapitel, eller rätt kapitel ELLER vers i fel bok), 5 (rätt bok), annars 0.
  Före 2026-12-01: 50/35/25/15/10.
- Nytt spelläge (flaggan `NEWUI`, i båda versionerna sedan 2026-12-01): smalare sifferrutor så boknamnet syns, mindre verstext,
  rutorna vänds en i taget. Under rutnätet: kort rad om vem som talar och situationen + vem som skrev (`notes` i data.json,
  t.ex. "Jesus undervisar i bergspredikan · av Matteus"; "troligen av …" när det är osäkert, "okänd författare" när ingen
  vet – gissa aldrig; tryck → Ge kontext).
- Jämföra (flaggan `NEWCMP`, i båda sedan 2026-12-03): inga andras gissningar alls förrän man klarat versen
  (👥-knappen finns bara i betan och syns först då). Efter versen ligger jämför-raden ‹ namn · poäng › överst ovanför
  rutnätet (`#cmpTop`) och byter stora rutnätet mot en annans gissningar. Bara dagens verser, inte tidigare dagar.
- Start/hem (flaggan `NEWHOME`, i båda sedan 2026-12-03): ej klara gruppverser → appen öppnar rakt in i nästa vers.
  Alla klara → startsidan; gruppkortet visar "Klart ✓ N p" + "Se dagens resultat →" (resultatrutan med topplista,
  chatt och "Se hur alla gissade"). I spelvyn, när gruppens verser är klara: knappar Vers 1–5 (med poäng) längst ner
  + Hem / Resultat & chatt. Gruppsidan: "Se hur alla gissade" och klickbara poängrutor.
  Stort maratonkort direkt under gruppkortet (rekord + placering i gruppen). Maraton öppnar en lobby (`openMaraLobby`)
  med Starta/Fortsätt och topplistan direkt (byt Hela Sverige/grupper).
- Duell (flaggan `NEWDUEL`, i båda sedan 2026-12-03, `duell.sql` + `duell2.sql` + `duell3.sql`): ⚔️-kort på startsidan →
  välj typ (⚡ Live / 🔖 Blint bokmärke / 🌫️ Färre ord / 🗺️ Var hände det? / 🕵️ Vem är jag? / 🔢 Närmast vinner; ♾️ Obegränsat togs bort ur menyn 2026-12-08 men gamla går att spela klart), sen utmana direkt (senaste motståndare + gruppmedlemmar, utan
  länk) eller skicka länk `?duell=KOD`. Motståndaren ser en pulserande rad/banner "X utmanar dig!" (pollar
  `my_duel_invites` var 8:e s) och en push-notis om hen slagit på notiser. Kolumnen `duels.kind` = live | steg | fri.
  - ⚡ Live: nedräkning 3-2-1 (servertid, `started_at` = now()+4 s), samma slumpade vers. Motståndarens alla rader syns
    överst som färgrader (inga böcker/siffror). Först rätt vinner; missar båda vinner flest poäng. Revansch. Pollar 1,5 s.
  - 🔖 Blint bokmärke (kind `steg`, ingen tid, 7 dagar; efter Versles "Blind Bookmark", sedan 2026-12-04): Gamla/Nya
    testamentet (två stora knappar) → bok på en stapel utan namn (bredd = antal kapitel, färg per grupp i `BGROUPS`/`GCOL`
    med förklaring under; namnet på vald bok visas ovanför markören) → kapitelstapel (bredd = antal verser) → versstapel.
    Dra med fingret (vibrerar per segment) eller ← Föreg./Nästa →, sen Bekräfta. 3 försök per steg (`STEP_TRIES`) med
    ledtråd "rätt ligger före/efter"; uteslutna delar tonas ner. Missar man boken/kapitlet 3 gånger tar det slut där; på
    versen räknas närmaste försöket. Poäng: steg·100000 − missar·1000 − versavstånd → längst kommen, sen minst missar, sen
    närmast versen vinner. Resultatet visar ✅❌ per steg. State i `st.bb`.
  - ♾️ Obegränsat (ingen tid, 7 dagar): vanligt spel, obegränsat antal gissningar (5 senaste raderna visas), "Ge upp"
    (tryck två gånger). Poäng 1000−antal gissningar; minst gissningar vinner.
  - Nya typer (2026-12-08, i båda, `duell4.sql`, kinds `ord`/`karta`/`vem`/`tal`): egen helskärm `#dgScr` (`dg*`-funktionerna,
    `DGK`). `duels.verse` = slumpfrö (`dgPlan`) → samma frågor för båda. Resultat via `duel_submit`, tabell `dgTable`.
    Listorna `DG_PLACES` (66 platser: 38 Israel + 8 i Egypten/Sinai + 20 på stora kartan med 7:e fältet "w", se nedan; SVG-kartan `mapBase` täcker lat 27.6–33.75, lon 29.6–36.6
    med Nilen/deltat, Röda havet, Suez- och Akababukten, grönt medelhavsklimat, skuggade berg (`mt`), etiketter som syns först vid zoom (`data-z`);
    startvy = Nildeltat–Israel, zoom/panorera `mapView`), `DG_PERS` (61 personer à 5 – de 18 sista (Eva … Kornelius) bara i nya dueller,
    ledtrådar, namnlista `DG_NAMES`) och `DG_TAL` (55 sifferfrågor) får bara fyllas på sist. Färre ord väljer bland de 426 första verserna.
    - 🌫️ Färre ord: nytt ord var 1,5 s, ✋ Jag vet! → boklista (samma som huvudspelet, `bookPick`), fel bok +3 ord, ge upp/missad = antal ord + 5. Minst ord vinner (score 1000 − ord).
    - 🗺️ Var hände det?: tryck på kartan, 100 − km fel. 5 platser.
    - 🕵️ Vem är jag?: 50/40/30/20/10 p per ledtråd, fel namn −5. Välj namn ur förslagen.
      Sedan 2026-12-08 kväll (v3, `dgV3`: frö > 1900000·1009): **8 ledtrådar**, 80/70/…/10 p – 3 mycket svåra ur `DG_VX` (3 per person) först, sen 2 svåra, 2 medel, 1 lätt.
    - 🔢 Närmast vinner: 7 frågor, 20 s, knappsats. Exakt = 100, annars 100 − procent fel.
    Edge Function `notify` omdeployad 2026-12-09 (texter för alla duelltyper inkl. Femkampen + `duel_done`/`duel_turn`/`sketch`).
  - Utan tid: länken skickas direkt när duellen skapas (dela-rutan öppnas, sedan 2026-12-08); var och en spelar när de vill. `duel_submit` sparar resultat
    (`c_res`/`o_res`, `c_score`/`o_score`); motståndarens resultat syns först när man själv spelat. "Dina dueller" i
    duellmenyn (`my_duels`, 14 dagar): Din tur / Väntar / vem vann (🆕 tills man sett det). Duellkortet visar
    "N dueller väntar på dig" / "nytt resultat".
  - Utmana flera (sedan 2026-12-04): efter att ha spelat finns "⚔️ Utmana fler med samma vers" (`duel_invite` klonar
    duellen med utmanarens resultat till en ny motståndare). Samma länk kan öppnas av flera – första blir motståndare,
    övriga får automatiskt en egen kopia (`join_duel` → `duel_clone`).
  MODE="duel", sparas lokalt i `vjb_duel_<kod>`.
- 🎨 Rita & gissa – live (`NEWRITA`, `rita.sql` + `rita2.sql`): live-rum. Rummet skapas, bjud in med
  länk `?rita=KOD`, värden startar (minst 2; admin/testare kan testa ensam). Alla ritar en gång i tur och ordning: tecknaren väljer bland 3 motiv
  (`RPROMPTS` i mallen, t.ex. "En orm i ett träd" → 1 Mosebok; vissa har flera godkända böcker som evangelierna) och ritar
  på en canvas (7 färger, 2 tjocklekar, ångra, rensa, ✓ Klar); drag skickas i bitar var 400 ms (`draw_stroke`). De andra pollar
  `draw_state` var 900 ms, ser teckningen växa och gissar boken i en boklista (`draw_guess`, max 12/runda). Poäng: först rätt
  3, sen 2, sen 1; tecknaren +1 per rätt. Faser: choose 25 s → draw 80 s → reveal 6 s (eller direkt reveal när alla gissat
  rätt / tecknaren tryckt Klar, `draw_finish`); servern flyttar fram faserna när någon frågar (`draw_tick`). Tabeller `draw_rooms`, `draw_players`,
  `draw_strokes`, `draw_guesses` (allt via RPC). Svaret (`books`) skickas bara till tecknaren tills reveal.
  Boklistan (`#drawBooks`) är halvgenomskinlig och ligger i nedre halvan så man ser teckningen medan man väljer bok.
  Ledtrådar som i Blint bokmärke (`rita6.sql`: `draw_guess` svarar `dir` = later/earlier, null om rätt böcker finns på båda
  sidor): fel gissning tonar ner böckerna som inte kan vara rätt, visar "💡 Rätt bok ligger senare i Bibeln än X – det är i
  Gamla testamentet" och testamentet som är kvar lyser upp (✨). State i `DRAW.bo` (lo/hi/wrong). `draw_book_options`
  (`rita5.sql`, 8 böcker) används inte längre. Vit ritbakgrund (live och skisser), svart penna som standard.
  Läge väljs av värden i lobbyn (`rita4.sql`, kolumn `draw_rooms.mode` = bok | ord, `draw_set_mode`, `draw_state` skickar `mode`):
  📖 Gissa bok (som ovan) eller 🔤 Stava ordet – tecknaren väljer bland `SKWORDS` (prompt = 1000 + index, `draw_pick_word`),
  gissarna får blandade bokstäver (`draw_letters`) och stavar (`draw_guess_word`); fel låser brickorna 3 s. Efter rundan:
  "Det var BRÖD", Ritad av X och versrutan. `liveWord()` i mallen. Utan rita4.sql faller allt tillbaka till bok.
  Varv (`rita7.sql`): värden väljer i lobbyn "Alla ritar 1/2/3 gånger" (`draw_rooms.laps`, `draw_set_laps`); `draw_next` tar den
  som ritat minst (`draw_players.drew_n`), rundor = spelare × varv, `draw_state` skickar `laps`.
  Komma tillbaka: rummet sparas lokalt (`vjb_rita`, 6 h, tas bort när spelet är slut). Startas appen om / man kommer tillbaka
  till fliken → hoppar rakt in igen (`ritaResume`). Har man stängt med ✕ visas raden "🎨 Du är med i ett Rita & gissa-rum
  [Gå tillbaka] ✕" (`ritaBar`). `draw_join` släpper in den som redan är med även mitt i spelet.
  Nås via "⚡ Rita live med kompisar" i skisserna (nedan) eller länk `?rita=KOD`.
- 🎨 Rita & gissa – skisser (flaggan `NEWSKISS`, i båda sedan 2026-12-05, `skiss.sql`, efter Versles "Sketch"): "Mer att göra" → Rita & gissa
  öppnar `skHome()`. Dagens skisser = upp till 3 godkända teckningar av andra (de man spelat idag + nya, äldst först, aldrig egna).
  Teckningen spelas upp drag för drag (`data.s[].p=[x,y,t]`, ritningar längre än 45 s komprimeras), klockan räknar upp och man
  stavar ordet med bokstavsbrickor (ordets bokstäver + utfyllnad till 12). Fel = +3 s, 60 s = missad, ✕ två gånger = ge upp.
  "✏️ Ritad av X" syns hela tiden. Efteråt: versen (text från data.json om den finns, annars bara referens) + "Läs i Bibeln"
  (YouVersion), "X % klarade den", Anmäl teckningen. Versrutan (`skVerseBox`): 📖 referens + kort rad om vad som händer
  (5:e fältet i `SKWORDS`, egna ord, t.ex. "Efter brödundret säger Jesus: Jag är livets bröd.") + versens text om den finns i
  data.json + länk direkt till versen.
  Rita själv: välj bland 3 ord (`SKWORDS` – 84 enkla svenska ord med vers + kort rad, t.ex. SPARV Matt 10:29; live-bokläget har 110 motiv i `RPROMPTS`, nya läggs alltid sist eftersom index sparas i rummet), 60 s, klockan startar vid första
  draget; två fingrar zoomar/panorerar (⤢ Visa allt); långa pauser kortas vid sparning. Admin/testare godkänns direkt; andras väntar på granskning ("🛡 Granska" i
  skisshemmet, bara admin, tryck på bilden för uppspelning). Anmälan döljer teckningen tills admin tittat (admin: tas bort).
  "Dina teckningar" visar status och hur många som gissat. Live-läget nås via "⚡ Rita live med kompisar".
  Tabeller `sketches`, `sketch_plays`; RPC `sketch_save`, `sketch_today`, `sketch_submit`, `sketch_report`, `sketch_mine`,
  `sketch_review_list`, `sketch_review` (intern `sketch_json`). Om RPC:erna saknas faller betan tillbaka till live-läget.
- 🎲 Lekar (flaggan `NEWLEK`, i båda sedan 2026-12-08, `lek.sql`, `lek.sql`): startsidan, kortet 🎲 Lekar under Duell (sedan 2026-12-09) → välj lek → rum, länk `?lek=KOD`.
  Gemensamt rumssystem: tabeller `lek_rooms` (game, status, rev, `data` alla ser, `secret` bara värden), `lek_players`, `lek_moves`
  (drag per steg); RPC `lek_create`, `lek_join`, `lek_state`, `lek_set` (bara värden, kräver aktuell `rev` → inga dubbla poäng;
  `p_add` poäng, `p_reset` ny omgång), `lek_move`. Värdens app styr spelet (`lekHost`): går vidare när alla online svarat eller
  tiden är slut. Värden borta 30 s → nästa spelare tar över. Sparas lokalt `vjb_lek` (6 h) + raden "🎲 Du är med i en lek".
  Admin/testare kan testa ensam. "Spela igen" i samma rum.
  - 🎭 Bluffversen (**i båda versionerna sedan 2026-12-05**, flaggan `NEWBLUFF`; `lekOk(k)` styr vilka lekar vanliga ser, "Mer att göra" → 🎲 Lekar): ett ord saknas i en vers (`bluffPick`, inga småord). Alla skriver ett blufford (60 s), sen röstar alla på det
    riktiga (30 s, eget ord spärrat). +2 rätt ord, +1 per lurad, +2 om man själv skrev rätt ord. Fylls ut med låtsasord så det
    finns minst 3 val. 3/5/8 rundor.
    🔤 Välj ordet (flaggan `NEWBVAL`, i båda sedan 2026-12-05): värden väljer i lobbyn ✍️ Hitta på bluff / 🔤 Välj ordet
    (`data.mode` = bluff | val) och svårighet (`data.lvl`, `BV_LVL`): 🟢 Lätt 3 ord/30 s/+1 p (slumpade ord), 🟡 Medel 4 ord/25 s/+2 p
    (lika långa), 🔴 Svår 5 ord/20 s/+3 p (lika långa med samma ändelse). Lockorden tas ur alla verser i data.json (`bvDecoys`).
    Fas `pick` → `show`. Går att spela ensam.
  - 📜 Tidslinjen: `TEVENTS` (58 händelser i bibelns ordning, index = ordning, kapitel-referens). Startar med 2 kort; alla lägger
    samma kort samtidigt (25 s), +2 rätt plats. 6/10/15 kort. Hela linjen visas på slutet.
  - 💬 Viskleken: alla får en vers, skriver om med egna ord (90 s), texten går vidare och skrivs om (75 s), sist väljer någon
    vilken av 4 verser det var (35 s). Kedjelängd = antal spelare, max 5. Hann man inte går texten vidare oförändrad (steg 1:
    `notes`-raden). Rätt gissning: +2 gissaren, +1 alla i kedjan. Kedjorna visas en i taget (värden trycker Nästa).
  - 👑 Sist kvar (`lek2.sql`, game `qz`): frågesport à la Postkodmiljonären. Alla svarar på samma fråga A–D (25 s, stor rund timer `#qzT` uppe till höger; sedan 2026-12-08 startar tiden först när Anton läst frågan: `d.go` = nu + `qzRead(q,r)`, `LEK.readUntil` ritar om). **Sedan 2026-12-09:** medan Anton läser syns bara frågan (väntruta `.qzwait` nere, stor fråga på storskärmen); vid `d.go` kommer alla fyra alternativen fram samtidigt (`.qzopts.pop`), går att trycka direkt och klockan startar. `qzRead`: finns inspelad fråga = `ANTON_MS[qNNN]` (+ `forsta_fragan` på fråga 1) + 1,3 s marginal (poll 1 s), annars 3,5–8 s efter textlängd. Alternativ-klippen spelas efter frågan men medan klockan går (väntar inte). **Tre liv** (`QZ_LIVES`, `d.lives`, ❤️ i raden under frågestegen): fel/inget svar = −1 liv, 0 liv = ramlar ner. Har alla som svarade fel förlorar bara de som inte svarade. **Snabbhetspoäng**: rätt svar = 100 → 10 p efter svarstiden (`lekMove` skickar `t:lkNow()`, senaste valet räknas). Vid slutet vinner de som står kvar, vid lika flest poäng;
    fel/inget svar = ute (tittar på resten). Har alla som svarade fel står de kvar, men de som inte svarade ramlar ändå (annars åkte ingen ut när en spelare var inaktiv). Solo: fel = slut. Frågorna i `SQ` i mallen
    ([fråga, [rätt, 3 fel], referens, nivå 1–3]) – 101 st: 2 lätta (nivå 1, 33 st), 3 medel (2, 29 st – gjorda svårare 2026-12-05), sen hälften svåra (3) och sist mycket svåra (4). 10/15/20 frågor.
    En ✂️ 50/50 per person (`data.half`). Rätt svar ligger i `secret` tills visning. +1 p per rätt; sist kvar vinner.
    **I båda versionerna sedan 2026-12-05 (flaggan `NEWQZ`, `LEKON = NEWLEK||NEWQZ`)** – vanliga ser bara Sist kvar av Lekarna.
    Startsidan: kort "NYTT SPELLÄGE · Sist kvar" direkt under Spela dagens vers (`#qzHome`, före maratonkortet).
    Egen logga (`lkLogo`: guldring, ikon + namn, snurrande strålar) och scen med guldpallar (`lkStage`/`qzStage`, `.pod`):
    ✓ när man svarat, fel → pallen blir ett hål och figuren ramlar ner (`.pod.fall`, vibrerar), ute = tomt hål,
    vinnaren står på hög pall med 👑. Alla Lekar-lobbyer har nu logga + scen i stället för chips.
    📺 3D-studio (flaggan `NEW3D`, **i båda sedan 2026-12-05**): scenen i Sist kvar är en 3D-studio (three.js r128 från cdnjs, laddas
    först när leken öppnas). Publik på läktare som klappar/jublar/suckar, programledaren Anton Fust (gul skylt "Anton Fust ▼" över
    huvudet) går runt och går fram till den som visas, stor frågeskärm med A–D (orange = ditt val, grönt/rött vid visning).
    Intro vid fråga 1 (om >12 s kvar): översikt av lokalen → kameran visar varje spelare med namn → Anton hälsar välkommen.
    Antons repliker visas som pratbubbla (text, inget ljud; listorna i `AL` + `q3dSay`). Kameran: fågelperspektiv bakom ens eget bås;
    vid visning zoomar den in (rätt: hopp + konfetti, fel: lampan släcks, skakar på huvudet och ramlar ner). Dra för att titta runt.
    Faller tillbaka till 2D om WebGL/three.js saknas eller fel uppstår; knappen "2D" och "📺 Studion i 3D: På/Av" i lobbyn (`vjb_no3d`).
    📸 Din figur (`avatar.sql`: kolumnen `profiles.avatar` jsonb + RPC `save_avatar`): knapp i lobbyn → selfie/bild → hud, hår (söks
    uppåt från ansiktet), skägg och tröja hämtas ur bilden (`avSample`, ovalen i mitten), går att ändra med färgväljare + frisyr
    (kort/hög panna/långt/flint), skägg, glasögon, 3D-förhandsvisning. Bilden sparas aldrig – bara `{s,h,b,sh,g,st}`. Lokalt i
    `vjb_av`, andras laddas med `avLoad`. Kod: `q3d*`/`av*`-funktionerna i mallen. Röst: manus för Anton i projektdokumentet
    `Anton-manus.md` – ljudfilerna är inte inlagda (text används i stället).
    🎬 **Studio v2 (2026-12-08 kväll, direkt i vanliga)** – ersätter allt ovan om studion/figuren:
    - Miljö `vjStudio(Z)`: rund scen (r 4,6, höjd 0,3, solstrålegolv med "SIST KVAR"/"VERSJAKTEN"), 7 läktarrader runt om med stolar och
      ~520 instansade åskådare (armarna animeras i `q3dAud`: klapp/jubel/suck), traverser + strålkastare, reklamband, kubskärm i mitten
      (frågan `Z.qt` på alla fyra sidor, loggan `q3dLogo` under introt), tunnel "ENTRÉ · STUDIO 1" med sminkrummets dörr längst in (`Z.door`).
      Rendering: sRGB + ACES + fysiska ljus (färger via `F.C`), inga skuggkartor – mjuka skuggfläckar `q3dBlob`. Typsnittet Anton laddas (Google Fonts, `q3dLoad` väntar ≤1,5 s).
    - Pallar `q3dPods`: på bortre halvan (båge ±125°), egen färg per spelare (`PODC`, du = guld), namn/poäng-skylt, röd buzzer (grön när svarat), lampring som släcks.
      Kameran bakom din pall (`q3dHome`) står lite snett så ditt eget huvud inte skymmer.
    - Intro-fas (`QZINTRO`): `qzStart` sätter `phase:"intro"` + `t0` + `ends` (`q3dIntroLen(n).total`, ~23 s för 6 spelare) före fråga 1; `qzNext` går
      vidare till första frågan när tiden är slut. `q3dIntro` (synkad på `lkNow()-t0`): helskärm (`#lekScr.qzintro`), dörren öppnas och alla går ut
      ur tunneln till sin pall (`q3dPath`; i din egen app går du först, med grön "DU ▼" `Z.meEl`), Anton: "Hej, jag är Anton Fust – och idag spelar
      alla de här!", kameran zoomar på varje spelare med namnet, sist "Nu börjar första frågan!". 2D-läget visar "🎬 Spelarna går in i studion…".
      Gamla appversioner klarar inte intro-fasen (de får starta om via uppdateringsraden).
      Ordning sedan 2026-12-08 kl 19 (`q3dIntroLen`, ~33 s för 6 spelare): jingel `ljud/jingel.mp3` (6,9 s sedan 2026-12-09: sista delen av Versjakten-jingeln med "Sist kvar", originalet 14,4 s klippt från 7,56 s; `QZ_JINGLE`) → Anton "Hej och välkomna! Nu kör vi –
      välkomna till Sist kvar!" → "Här är de som spelar idag!" + entrén → namn för namn, och spelaren gör en rörelse (`q3dGest`: vinkar/hoppar/snurrar/dabbar/klappar,
      efter `q3dHash(id)%5`) → regler (tre liv, snabbhet) → "Då kör vi – här kommer första frågan!". Lampringen visar liven (gul/orange/röd/släckt, `q3dLamp`).
    - Ljud: `vjPlay` (jingeln), `antonSnd(keys)` spelar `ljud/anton/<nyckel>.mp3` för nycklar som finns i `ANTON_SND` (sedan 2026-12-09: 45 filer från Resemble AI (intro, 14 namn, q001–q004 + 9 svåra frågor, reaktioner). Reaktionerna i visningen har ljud: `AK` = nycklar till `AL`, `alK` väljer helst en replik med inspelat ljud; rätt → [namn, ratt_N], ute → [nej, namn, fel_N], miste liv → [namn, liv_aj]. tiden_ute, ratt_svar_ar, sista_livet finns men är inte inkopplade; Alternativen: klipp `qNNN_i` (i = index i `SQ[q][1]`, 0 = rätt) spelas efter frågan i skärmordning (`qzAltKeys`, `d.opts`) när frågan + alla fyra finns (`qzAltOk`); (väntar inte längre – klockan startar efter frågan). Nya ljud: lägg till längden i `ANTON_MS` (ms, `ffprobe`). **2026-12-10: alla 125 repliker omgjorda med rösten "Fust 3.0"** (klonad från Antons eget röstmeddelande, svenska `sv-SE`) + ny `regler_poang`; gamla `regler`, `liv_aj`, `sista_livet` raderade (125 filer = 125 nycklar i `ANTON_SND`). Generering: Text-to-Speech, rader åtskilda med `[long-pause]` (~1,6 s paus), ≤ ~2 000 tecken/omgång, siffror utskrivna ("Tolv"). Efter ~60 s ljud krymper pauserna → håll omgången ≤ ~70 korta rader eller ~1 min ljud; en enstaka rad kan hoppas över (omg. 1 hoppade över "Jerusalem." – q003_2 omgjord separat; Henrik lyssnade och bekräftade) – kontrollera antal bitar (`silencedetect d=0.9`) och längd mot textlängd. Klipp: loudnorm I=-18 på hela filen, 40 ms före/100 ms efter, mono 44,1 kHz 96 kbps. Kostnad ca 3,5 cent/1 000 tecken ($8,95 → $8,69 för ~4 200 tecken). Intro-luckor förlängda: hej 4,8 s, regler 7,3 s, efter regler 2,7 s. Voice Changer (tal→tal) gav fel på filer >6 s 2026-12-10. **2026-12-10 em: alla 142 frågor (+ 4 alternativ var) har ljud** + 16 namn till (johanna … lars) + `sista_fragan`, `svarare`, `sover`, `fel_3` ("Ojdå, ojdå…", nu i `AK.wrong`), `fel_4`, `fel_5` = 762 filer = 762 nycklar i `ANTON_SND`; `ANTON_MS` har alla frågor. 16 omgångar à 40 rader (~1 100 tecken) klistrade in med `document.execCommand("insertText")` (snabbt) – pauserna krymper från ~2 s till ~0,3 s under en omgång, så klippningen tar alla tystnader ≥ 0,12 s och slår ihop där pausen är kortast i förhållande till grannarna tills antalet stämmer, och kontrollerar att frågan är längst i varje grupp om fem. Siffror utskrivna ("Trettiotvåtusen", "Psalm tjugotre", "Första Korinthierbrevet", "En"). Kostnad ~94 cent ($8,69 → $7,75). Resemble: max ca 1 000–1 500 tecken per generering (1 723 gav fel), `<break time="2s"/>` ger ca 1 s paus; regelrutan i introt förlängd till 6,2 s; Resemble ignorerade `<break time="2s"/>` men gav ~0,5 s pauser – klipps med `silencedetect`-liknande analys;
      manus med filnamn i projektdokumentet `claude/Anton-manus.md`). `q3dSay(txt,ms,key)`. Ljudet låses upp vid första tryck (tyst data-mp3). 🔊/🔇-knapp i 3D-rutan (`vjb_mute`).
    - Storskärm (2026-12-09, ersätter kuben): stor skärm `Z.scr` (7 m bred, guldram + LED-list) ovanför tunneln bakom Anton, visar frågan `Z.qt`.
      Pallarna står nu på närmre halvan vända mot Anton/skärmen (`q3dPods` a=off, `q3dPath` anpassad, gånghastighet 4,0). Medan Anton läser frågan
      (`d.go`) zoomar kameran in på skärmen (`q3dScrZoom`), sedan tillbaka bakom din pall (`q3dHome`, tittar mot skärmen). Backup utan skärm: ingen i repot (git-historik).
    - Frågevyn utan scroll (`#lekScr.qzplay`): 3D-remsan krymper (min 150 px), svaren 2×2, 2D-knappen uppe till vänster.
      Sedan 2026-12-09: i 3D syns bara alternativen nere (stora knappar `.qzopts`, blå/guld, `qzFit` krymper långa ord) + 50/50 – frågan, nivå, fråga x/y och ens ❤️ står på storskärmen.
      Anton har ingen pratbubbla med frågetexten (bara "Första frågan!" osv.). 2D-läget visar fortfarande frågekortet + stegen.
      2026-12-09 kväll: kameran stannar nära storskärmen hela svarstiden (`q3dAskCam`/`q3dBase`, hem igen vid visning), 3D-ytan fyller höjden, rubrikens ⏱ dold under svarstiden (runda klockan räcker), 50/50 visas som "använd".
      Buggar rättade: 50/50 räknades som svar och avslutade frågan (`lekDone` kräver `o>=0` i qz), `lekShare`-felet vid nytt rum, slutrubriken ("Du ramlade ner!"/"Ingen stod kvar!" när ingen vinner; texten "Ingen står kvar").
      Figurer 2026-12-09 kväll: verkligare ansikten (`mkHead` + `mkEye2`: mindre ögon med ögonlock/fransar, näsrygg + näsvingar, stängd mun med läppar, större öron; gamla `mkEye` oanvänd), hattar `ko` kockmössa, `pa` partyhatt, `hh` hög hatt, `vi` vikingahjälm, `so` sombrero (`mkHat`), mönster `dot` prickig, `zig` sicksack, `blm` Hawaii (`patTex`).
      🚪 Ny start (2026-12-09 kväll, ersätter äldre intro-ordning): lobbyn har inget sminkrum. Starta → fasen `smink` (`QZ_SMINK` 60 s, jingel): alla är i sitt sminkrum
      (🎨 Ändra utseende, knappen "Klar – gå in i studion" = `lekMove({ready:1})`; `lekInput` räknar `smink`, värden går vidare när alla är klara/tiden slut) → fasen `intro` (`t0`):
      0–4,5 s `smkExitStart/Step` – figuren vinkar, dörren öppnas och arenan syns genom den (portal: `q3dPortalCam` ritar arenan från tunneln, `q3dPortalCopy` kopierar till dörrytan `SMK.ptx`),
      kameran åker fram tills dörrytan fyller bilden och arenans kamera tar över i samma bild (`smkExitEnd(true)`, fov lånas och går tillbaka till 66) → kameran följer en bakifrån hela vägen till pallen (`Z.fdir`)
      → när alla står (`walkEnd`): Anton "Hej och välkomna!" (`hejEnd`) → jingeln (`jEnd`) → namn → regler → första frågan (`q3dIntroLen`). Andras figurer hämtas om vid introt (`AVTRIED` nollas).
      💩 Leon (2026-12-09, ändrad kväll): `d.leon` = fråga 3 (om ≥4 frågor), Leon i tomteluva + jultröja. Visningen 18 s med `leonAt`. Hysset slumpas per spel (`d.lk`):
      0 bajsar mitt på scenen, 1 dansar (snurr, disco, hopp), 2 kastar tre snöbollar på Anton, 3 sätter en tomteluva på Antons huvud (`L.hat`, sitter kvar resten av spelet).
      Springer sen ut med armarna i luften – pratbubbla "God juuul! 🎅" (`q3dKid`). Repliker i `LEON_SAY`/`LEON_BUB`, 2D-text `LEON_2D`.
      🧸 Nova + Antonia (2026-12-09 kväll): `d.nova` = fråga 6 (om ≥8 frågor; aldrig samma gång som Leon), visningen 20 s med `novaAt`. Nova (nästan bebis, rosa prickig klänning)
      tultar ut ur tunneln med en nalle, lägger den vid Antons fötter (Anton går till `N.AN`), springer ut igen – Antonia (blont långt hår) springer efter, fångar henne, lyfter upp
      henne och bär ut henne (`q3dNova`/`q3dNovaMk`). Pratbubblor via `Z.kidReq` (en åt gången). Nallen ligger kvar på scenen resten av spelet.
      🎤 Antons roliga kommentar (2026-12-09 kväll, utöver `d.spot`): i varje visning utan Leon/Nova och inte sista väljer värden (`qzQuip`) en annan spelare än `d.spot`
      (roterar, `d.cmd`) och en rad ur `QZ_Q` (snabbast, fel svar, inget svar, leder, hatt/tröja/glasögon/skägg/fluga … ur figuren, annars allmänna; använda rader `d.cmu`).
      `d.cm={p,k,g,t}`, visas vid `d.cmAt` (5,4 s in). 3D: `q3dQuip` – kameran på spelaren, Anton säger raden (ljud: bara `namn_…`), spelaren gör gest `g` (`P.qg` i `q3dAnim`). 2D: "🎤 Anton: …".
      ⏱ Visningen mellan frågorna 16 s (`QZ_SHOW`, var 9 s), sista 9 s. **Värden har ingen Nästa-knapp längre** – allt går automatiskt ("Nästa fråga kommer strax…").
      🎙️ Frågeval (`qzPickList`): inspelade frågor (`ANTON_MS`) först, sen sådana som inte varit med på länge. Mellannivån har inga inspelningar → lånar inspelade lätta frågor
      så länge de inte varit med. Sedda frågor: värdens `vjb_qz_seen` (80 senaste) + rummets `d.seen` (följer med "Spela igen"). Första spelet = 10 inspelade frågor.
      🗣️ Anton säger bara förnamnet (`q3dFirst`; "Ulf Johansson" → "Ulf", `namn_ulf`).
      🚪 Sminkrummet → direkt ut (2026-12-09 kväll, ersätter "alla går ut samtidigt"): stor grön pulserande knapp "🚪 Klar – gå in i studion!" (`.smkgobtn`), även längst ner i
      Ändra utseende (där heter den vanliga knappen "✓ Spara"). Klar → `qzReady()`: `lekMove({ready:1,t})` + dörr-animationen direkt; man går ut till sin pall och ser arenan
      (`q3dArrive`, helskärm, rad "⏳ Väntar på …" `#qzWt`, musiken på `SND_V.up`) och de andra komma ut när de trycker Klar ("Och där kommer Valter!"). Värden lägger ut
      klar-tiderna i `d.rt` (lek_state visar bara egna drag för icke-värdar). Promenaden börjar `QZ_GOD`=3,75 s efter Klar (`q3dWalk`, högst `QZ_WALK`=6,4 s). När alla är klara
      eller 60 s gått → `intro` med `rt` (saknade = t0, går ut då) och `w` = när sista står vid pallen. Intro (`q3dIntroLen(n,w)`): hej → jingel → "Här är de som spelar idag!"
      → **svep** (`q3dSweepCam`: kameran högt på andra sidan scenen, 2–3 pallar i bild, i vinkelordning) där alla vinkar (`q3dWave`) och den som ropas upp gör en rolig gest
      ur `QZ_FUN` (hopp, dab, muskler, hönsdans, robot, snurr, disco, flygplan, jazzhänder, bugning, klapp, skratt – ordningen roterar med t0) + gul namnskylt (`Z.nmEl`) → regler → första frågan.
      Musik i sminkrummet: `ljud/smink.mp3` (Henriks "Makeup Lobby", loop, volym `SMKMUS.vol` .16, tonas ut när fasen byts; `smkMusic`). Ingen jingel i sminkfasen.
      Sminkrummet: fliken 🎉 Outfit (`AVERA`/`AVFIT`: Bibeltid, 60-, 70-, 80-, 90-, 00-tal, Nu, Svenskt – slumpar färdig outfit), hattar `pb` pannband, `mk` midsommarkrans, `sm` studentmössa, `bh` bucket hat.
      Titta på figurer utan att spela: kör `await eval(await (await fetch('src/skiss_ansikte.js')).text())` i konsolen (galleri; `window.__figs` = egna figurer).
      Storskärmen (`q3dScreen`, ny 2026-12-09): strålbakgrund + guldram (`q3dScrBg`), rubrikrad FRÅGA x / y + ❤️ (`q3dHeart`) + nivåskylt, frågan i ruta (stor medan Anton läser),
      alternativen som tv-sexkanter med linje genom raden (orange = ditt val, grönt/rött vid visning), text krymps (`q3dFitFont`) i stället för att klippas. Tidsremsa `Z.tbar` under alternativen (guld → röd sista 5 s).
    - Figurer `vjFig()` (`mkPerson`, `bake` slår ihop delar per material): ögon, ögonbryn, mun, 7 frisyrer (kort/hög panna/långt/lockigt/hästsvans/
      knut/flint), skägg (hel/mustasch/stubb), fräknar, läppstift, glasögon (runda/fyrkantiga), hattar (keps/mössa/cowboyhatt/krona/tomteluva),
      hörlurar, halsduk, slips/fluga, tröjor (T-shirt/hoodie/skjorta/kavaj/jultröja/fotboll med "10"/klänning/bibeldräkt), mönster (randig/rutig),
      tryck (kors/fisk/hjärta/stjärna/VJ), byxor/shorts/kjol/overall, sneakers/kängor/finskor.
      Sparas i `profiles.avatar` med korta nycklar (`AVDEF`: s,h,st,e,b,bs,g,gc,tp,sh,s2,pt,pr,pa,bo,so,sk,ht,hc,hp,sc,ti,tc,fr,lp); `avPack` sparar bara
      det som skiljer sig från standard (`save_avatar` tar max 400 tecken). Gamla `{s,h,b,sh,g,st}` fungerar. Utan sparad figur: `avDefault(id)` (hash).
    - 💄 Sminkrummet (`SMK`, `smkInit`/`smkMount`): lobbyn i Sist kvar visar sminkrummet varje omgång (spegel med lampor, dörr "STUDIO" med
      "I SÄNDNING", figuren på vridplatta – dra för att snurra). "🎨 Ändra utseende" → `avUI`: flikar Ansikte/Hår/Hatt/Tröja/Byxor/Skor/Extra,
      🎲 slumpa, 📸 Selfie (färger via `avSample`), ✓ Klar sparar. Ersätter "📸 Din figur".
- 👋 Helskärmsnotis "Hej! Lägg till Versjakten på hemskärmen" (flaggan `APPINTRO`, i båda sedan 2026-12-05): visas en gång
  per telefon (`vjb_appintro`) strax efter start, bara när man inte öppnat som app. Kort förklaring (tre prickar → Lägg till på
  hemskärmen / Installera app) + knappar "🤖 Jag har Android" / "🍎 Jag har iPhone" → numrerade steg på nästa sida; "📲 Lägg
  till nu" om webbläsaren erbjuder installation; "Inte nu".
- 📨 Inbjudan öppnad i webbläsaren (flaggan `NEWINV`, i båda sedan 2026-12-05): öppnas en länk med `?grupp/spela/duell/rita`
  utanför appen (t.ex. Messengers inbyggda webbläsare eller gamla webbläsaren) visas först en helskärm (`invGate`):
  inloggad → "✅ Fortsätt som X" / "📲 Jag har Versjakten på hemskärmen" / "🔄 Det är inte jag – byt profil" (loggar ut);
  ej inloggad → "📲 Jag har appen" / "🔑 Logga in med min kod" / "🆕 Jag är ny". "Jag har appen": Android får
  "Försök öppna appen direkt" (intent://-länk), alla får "Kopiera inbjudan" + steg. I appen: knappen "📋 Klistra in
  inbjudningslänk" längst ner på startsidan (`pasteInvite`, läser urklipp eller frågar, tar länk eller
  gruppkod). Hemskärmsnotisen visas inte efter inbjudansrutan. Inloggning med kod tar nu också med duell-/rita-länken.
- Duellbannern ("X utmanar dig! Tryck för att köra") har ✕, döljs efter 8 s och när en ruta är öppen (z-index under modaler)
  så den inte täcker hem-/stängknappar (sedan 2026-12-05, båda versionerna).
- Webbapp + push (flaggan `NEWAPP`, i båda sedan 2026-12-03, `push.sql`, `push_tid.sql`): manifest + service worker (ingen
  cache) gör sidan installerbar. Startsidan: rad "Lägg Versjakten som app" (dold när man öppnat som app) och "Slå på
  notiser". `openPush()`: slå på/av, testnotis, installationshjälp (Android: Google Chrome → ⋮ → Installera app; iPhone:
  ⋯ längst ner till höger → Dela → Lägg till på hemskärmen – notiser på iPhone bara från hemskärmen).
  Valbar tid för "Dagens vers"-påminnelsen (flaggan `PUSHTIME`, 05:00–22:30 varje halvtimme, standard 08:00, kan stängas
  av) via `set_push_time`/`my_push`. Prenumerationer i `push_subs` (`notify_time`, `last_daily`) via `save_push`/`delete_push`.
  Edge Function `notify` (Verify JWT AV; hemligheter `VAPID_KEYS` och `NOTIFY_SECRET` i Edge Functions → Secrets; samma
  NOTIFY_SECRET i Vault som `notify_secret`) skickar: duellutmaning (trigger på `duels` via `notify_push()`/pg_net, text
  efter duelltyp), dagens vers (pg_cron `versjakten-dagens-vers` var 15:e min → de vars tid passerats, som inte fått den
  idag och inte spelat) och testnotis. Notislänkar är relativa (`./`, `./?duell=KOD`) så de öppnar i rätt version.
  Duellänkar öppnas i appen bara om den är installerad via Chrome (riktig app, inte genväg). Brave fungerade för Henrik.
  `body.fixv` låser sidan så den inte går att dra i sid-/höjdled.
- Ny version → fråga om omstart (sedan 2026-12-05, båda): `build_beta.py` sätter `APP_VER` (tidsstämpel). Sidan hämtar sig själv
  (no-store) vid återkomst till appen, efter 20 s och var 3:e min; nyare `APP_VER` → rad "🆕 Versjakten har uppdaterats
  [Starta om] ✕" längst ner (`#verBar`).
- 💛 "Känner du dig nere?" (flaggan `NEWCHEER`, i båda sedan 2026-12-08): rad på startsidan under "Mer att göra" →
  välj känsla (Orolig/Ledsen/Trött/Rädd/Ensam/Ge mig bara en vers) → uppmuntrande bibelord. Listan `CHEER` i mallen
  ([bok, kap, från, till, känslor, ev. startfras]); texten hämtas ur data.json (SFB15), så nya verser måste finnas där.
  Knappar: Ett ord till, Läs i Bibeln, Skicka till någon (dela), byt känsla. Första rutan visar BRIS 116 111 / Självmordslinjen 90101 / 112.
- "Ge kontext"-knapp efter varje vers (ingen automatisk popup). Länk till kapitlet i YouVersion (SFB15, id 1223).
- Färgförklaring visas en gång efter första gissningen.
- 🧸 Versjakten för barn (flaggan `NEWKIDS`, i båda sedan 2026-12-05, ingen SQL, inget ljud): första rutan i "Mer att göra" →
  skärmen `s-kids` (`renderKids`, state `KIDS`). Allt lokalt.
  - 🧠 Lär dig versen (`KMEM`, 24 barnverser ur data.json, 2 nya per dag: `memRef(slot)` = (dayNum(TODAY)·2 + slot) mod antal):
    steg 1 läs högt, steg 2–4 göms 1/3, 2/3 och alla ord – barnet trycker orden i rätt ordning (gul lucka = nästa).
    Klar-status `vjb_kids_mem`, inlärda verser `vjb_kids_learned`.
  - 🎬 Flanelltavlan (`FSTORIES`): bibelberättelser i filtstil som man bläddrar i (Nästa/Bakåt eller svep); figurerna glider
    lugnt till nästa läge (`FL.dur` 2,6 s). Varje berättelse = funktion som bygger SVG:n och returnerar `{pages,draw(p,k,now)}`
    (`fJericho` Josua 6, 6 sidor; `fJona` Jona 1–3, 7 sidor). Fråga på slutet, ⭐ första gången rätt (`vjb_kids_flan`).
    Ny berättelse: skriv en `fXxx(svg)` med hjälparna `fPerson/fPut/fBubble/fTag` och lägg till i `FSTORIES`.
  - Lärospel: 🖼️ Vilken bild? (`KPIC`), 🔢 Berättelsen i ordning (`KORD`), ✏️ Vilket ord fattas? (`KFILL`, verser ur data.json),
    📚 Var står det? (`KBOOK`, ledtråd GT/NT, "Mer om boken" via `openBook`). 5 frågor per runda (3 i ordningen).
  - Stjärnor totalt i `vjb_kids_stars`.

## 2026-12-08 (flaggan `NEWDEC`, i båda sedan 2026-12-08)
**Lanserat i båda 2026-12-08:** nya verser i dagens/gruppens verser från `VMORE_FROM`=2026-12-09, Bluffversen (`NEWBLUFF2`), Tidslinjen syns i vanliga (`NEWTID2`), Rita & gissa-ändringarna (`NEWRITA2`). Resten nedan (`NEWDEC`) lanserades också samma dag; genvägen ?gissa finns i båda manifesten.
- Svarta (uteslutna) böcker i boklistan är spärrade. Rätt bok fylls i automatiskt (`autoBook`). Verstext 22 px.
- 🏆-knapp i spelvyn (`openStand`): ställning idag/veckan i gruppen (annars Hela Sverige), maraton i maratonläget, "X p efter Y".
- Startsidan visas alltid först; `?gissa` går rakt in i nästa vers (genväg i beta-manifestet). Utan grupp: "Kör dagens vers".
- Kontextraden (`notes`) visas även i maraton och live-duell.
- 35 nya verser (index 426–460: små profeter, Jak, Jud, 3 Joh, roliga). `vlen(day)` håller dagens/gruppens verser och dueller på 426
  tills `VMORE_FROM` sätts (datum när det lanseras i båda) – annars får beta och vanliga olika dagsverser. Maraton använder alla.
- Bluffversen: `DATA.bluff` (48 mindre kända verser, index 10000+) + nya verser; ovanligaste ordet tas bort (`bluffPickHard`). Visningen skickar `full`-text.
- Tidslinjen: raderna säger "Lägg FÖRE/EFTER …" / "Mellan … och …" (`tidSlotTxt`).
- Rita & gissa: `RSTORY` (36 berättelser, prompt 2000+i i ordläget, flera godkända svar – klienten skickar huvudordet), också sist i `RPROMPTS`
  (index 110+). Ordläget = skriv med tangentbord. Poll 380 ms, drag skickas var 160 ms, inkommande drag ritas fram mjukt (`drawAnimIn`).
  Flödet visar bara "X gissade fel". Spela igen i samma rum: `rita8.sql` (`draw_restart`, körd 2026-12-08).
- Skisser (ej byggt): figur i PS2-stil med klädflikar, dörr in i studion, buzzer + poängtavlor i Gissa versen/Sist kvar.

## 2026-12-08 kväll (direkt i vanliga)
- 🎨 Rita & gissa (`rita9.sql`, körd 2026-12-08): alla skisser godkänns direkt (gamla väntande släpptes; anmälan döljer fortfarande).
  Live: poäng efter tid via `draw_pts` – gissaren 10–100 p efter tid kvar av 80 s, +20 till den som är först, tecknaren +25 per rätt.
  Toasten visar "+87 p · 12 s · först! ⚡". `draw_state` skickar inte andras gissade bok förrän reveal.
- ↩️ Bakåt på Android (`NEWBACK`, 2026-12-08): bakåtsvep/knapp stänger översta rutan/overlay (`bkHandle`, z-ordning) eller går ett steg tillbaka (play/kids/group/board → tillbaka, profil → Jag, övriga → hem). På startsidan: toast "Tryck bakåt igen för att stänga Versjakten". Fälla via `history.pushState({vjb:1})` vid första tryckning.
- 🧸 Barnläget (`NEWKIDS2`): "Var står det?" har en filtbild per berättelse (`KSCN`, samma ordning som `KBOOK`, hjälpare `KS`,
  `kBookPic`). "Vilken bild?" är borttaget ur menyn (`KPIC` finns kvar i koden).
- Allt som bara fanns i betan ligger i båda sedan 2026-12-08 (flaggan `ALLB`): 💛 Känner du dig nere? (`NEWCHEER`), alla Lekar
  (`NEWLEK`, även Viskleken), fokusprickar i spelvyn, "📨 Utmana med ditt resultat", gruppdelning med `?spela` (nu till vanliga).
  Undantag: 👥-knappen (bara betan). Exempelreklamen växlar mellan `ADS`: Polkapengen, Valters rabalder (Gocart nära dig), Klasströjor.

## 2026-12-08 kväll 2 (direkt i vanliga, ingen flagga)
- 🎨 Rita & gissa, skriv-läget: gissaren vet inte svaret (prompten döljs till reveal), så klienten matchar gissningen mot alla
  `RSTORY`/`SKWORDS` (`drawCands`: `wPhon` gör Z→S, C→K, PH→F, W→V, dubbelbokstäver → en; `wLev` tillåter 1 fel från 5 bokstäver,
  2 fel från 9; varje ord i en mening testas också) och skickar upp till 4 huvudord till `draw_guess_word`. Zackeus = SACKEUS,
  "röda havet", "Den brinnande busken", "David" (→ GOLIAT) godtas. Ingen SQL.
- 📨 Länken skickas direkt: duell utan tid (`createDuel` → `duelShare`), Rita-rum (`drawNew` → `drawShare`) och Lekar (`lekNew` → `lekShare`).
  Introt i nya duelltyper har "📨 Skicka länken". `duell5.sql`: när utmanaren spelar klart fylls resultatet i på alla kopior av
  samma utmaning (samma challenger/kind/verse) som skapats via länken innan – KÖR i Supabase (utan den saknar kopiorna utmanarens resultat).
- Nya dueller (`dgSeedNew`): slumpfröet är delbart med 1009 (`dgV2`). Från 2026-12-08 kväll är fröet dessutom > 1900000·1009 (`dgV3`, ryms i int4) → 8 ledtrådar i Vem är jag?. Gamla v2-dueller har kvar 5. Gamla frön ger exakt samma frågor som förut (38 platser, 43 personer).
  - 🕵️ Vem är jag?: `DG_PX[namn]` = [svåra, medel, lätta] extra ledtrådar (2–2–1 per person, bl.a. namnets betydelse). `vemClues(pi)` tar
    2 svåra + 2 medel + 1 lätt ur DG_PERS + DG_PX, seedat → olika startledtrådar varje duell, samma för båda.
  - 🗺️ Var hände det?: två kartor (`MAPDEF`, `mapUse(id)`: `il` = Israel–Egypten–Sinai, `w` = 🌍 Bibelns värld lat 27–42.6, lon 10.5–49.5,
    `mapBaseW` med Medelhavet, Svarta havet, Röda havet, Persiska viken, Nilen, Eufrat, Tigris, öar). `mapOf(pi)`, `mapPts(km)`:
    stora kartan 100 − km/10, mkm = haversine där. Nya dueller: 3 platser `il` + 2 `w`. 20 platser på stora kartan: Nineve, Filippi,
    Efesos, Patmos, Antiokia, Tarsus, Malta, Rom, Aten, Korint, Ur, Haran, Ararat, Babylon, Susa, Lystra, Cypern (Salamis), Berea, Laodikea, Troas.
  - 🎯 Öva på kartan (`mapPractice`, `mp*`): "Mer att göra" → 🗺️ Öva på kartan, eller knappen i duellmenyn när Var hände det? är vald.
    Ensam, ingen tid, flikar Israel–Egypten / 🌍 Bibelns värld / 🔀 Blandat (`vjb_mp_set`), 💡 Ledtråd = streckad ring runt platsen,
    referensen visas, rätt svar + rad efter varje plats, summa i hörnet.
- Rita & gissa "Menade du …?": hittar `drawCands` inget skickas ingen gissning – i stället visar `drawSuggest` upp till 3 närmaste ord ur hela
  ordlistan (RSTORY inkl. andra svar + SKWORDS, ungefär hälften rätt bokstäver räcker, början av ord räcker) som knappar + "Nej" (skickar ändå).
  `wPhon` gör nu också Ä→E, Å/Ö→O, J/Y→I. Förslagen kommer inte ur svaret, så de avslöjar inget.
- 🕵️ Vem är jag?: 18 nya personer sist i `DG_PERS` + `DG_PX` (Eva, Sara, Isak, Rebecka, Rakel, Boas, Jonatan, Hanna, Jesaja, Jeremia, Nehemja,
  Mordokai, Isebel, Marta, Maria Magdalena, Matteus (även Levi), Barnabas, Kornelius) – bara i nya dueller (gamla frön väljer bland de 43 första).

## 2026-12-09 (direkt i vanliga, ingen flagga)
- Boklistorna är likadana överallt: huvudspelet (`openBooks`, även maraton/live-duell), Rita & gissa (`drawBookPicker`) och Färre ord
  (`bookPick`, flikarna GT/NT borttagna) visar alla 66 i en lista med rubrikerna GT/NT och öppnas med gränsen Malaki | Matteus mitt i
  rutan (`bkStart`, NT-rubriken har klassen `ntH`). Undantag: vald bok → den; kan rätt bok bara ligga i ett testamente → första möjliga.
  Blint bokmärke har kvar sin stapel (börjar med val av testamente).

## 2026-12-09 – nya notiser: duell utan tid spelad + någon gissade din teckning (aktivt sedan 2026-12-09, inte provat med riktig notis än)
- `duell6.sql`: trigger `duels_notify_upd` (efter update av `c_done`/`o_done`, inte live) → `notify_push`:
  `duel_done` (båda klara → notis till den som spelade först, `to` = c | o: "⚔️ X har spelat klart! Er duell är avgjord – tryck för
  att se vem som vann.") och `duel_turn` (motståndaren spelade före utmanaren → "⚔️ Din tur mot X!" till utmanaren).
  Utmanaren först → ingen ny notis (motståndaren har redan "X utmanar dig"). Samma tag `duel-KOD` → ersätter utmaningsnotisen.
- `notify_function.ts` har de två nya typerna (+ texterna för de nya duelltyperna). Ingen ändring i appen.
- **Kört 2026-12-09 (Claude via Henriks Chrome):** `duell5.sql`, `notify` omdeployad med hela `src/notify_function.ts` (Verify JWT fortfarande AV),
  `duell6.sql` och `skiss2.sql`. Kontrollerat i databasen: funktionerna stämmer med repot och triggrarna `duels_notify_upd` / `sketch_plays_notify` finns.
  Triggrarna skapas med `create or replace trigger` (ingen `drop`) så Supabase inte varnar för "destructive operations".
- Köra SQL åt Henrik i Chrome: öppna `…/sql/new?skip=true` (annars hamnar man i senaste snippet), hämta filen från raw.githubusercontent.com i sidan,
  lägg den i urklipp (`navigator.clipboard.writeText`, klicka i editorn först) och klistra in med Ctrl+V. Länk med `?content=` klipps vid ca 2 800 tecken.
- 🎨 Notis när någon gissat din teckning (skisser): `skiss2.sql` – trigger `sketch_plays_notify` (efter insert,
  bara rätt gissning, bara nr 1, 2, 3, 5, 10, 20 och 40 per teckning) → `notify_push` typ `sketch` (`id`, `by`). Text: "🎨 Valter gissade
  din teckning! BRÖD på 12 s – 3 har klarat den nu." Tag `sk-ID` (uppdateras i stället för att staplas). Öppnar startsidan – ingen
  direktlänk till "Dina teckningar" finns (idé: `?skiss`).

## 2026-12-09 – Lekar under Duell + välj antal omgångar (direkt i vanliga, ingen flagga)
- Startsidan: 🎲 Lekar är ett stort kort (`#lekRow`, `mbig`) direkt under ⚔️ Duell → `lekMenu()`. Lekar och Öva på kartan är borttagna ur "Mer att göra".
- Lekar-menyn: rubrik "Öva ensam" + kort 🎯 Öva på kartan med grön etikett ÖVNING (`.ovtag`). Övningen: rubrik "🎯 Öva på kartan ÖVNING",
  välj antal platser 5/10/20/∞ före första platsen (`MP_NS`, `vjb_mp_n`, standard 10), räknare "3/10 · 240 p", resultatruta `mpDone`
  (poäng av möjliga, snitt km, "poängen sparas inte", Öva igen / Utmana någon i Var hände det?).
- Dueller – välj antal i duellmenyn (`DNS`, raden `.dnsel`, sparas per typ i `vjb_duel_n`): ⚡ Live bäst av 1/3/5, 🔖 Blint bokmärke 1/3/5 verser,
  🌫️ Färre ord och 🗺️ Var hände det? 3/5/7/10, 🕵️ Vem är jag? 3/5/7, 🔢 Närmast vinner 5/7/10. Beskrivningarna har `{n}` (`dkDesc`).
  Standardantalet ger samma frö/vers som förut (gamla appar klarar dem). Annat antal → **negativt frö** `-(q·32 + n)` (`dvSeed`, `dvN`, `duelN`):
  - Nya duelltyper: `dgPlan` tar `n` frågor; negativa frön räknas som v3 (alla listor, 8 ledtrådar). Kartan: round(n·2/5) på stora kartan.
  - Live/Blint bokmärke: verserna = `dvVerses(verse)` = dgPick(n, 461, frö) (`DV_POOL`, ändras aldrig). State per vers: `vjb_duel_<kod>_<i>` (`duelStKey`).
  - Blint bokmärke: efter varje vers "Nästa vers →" (`bbGoOn`), framsteg i `vjb_duel_<kod>_m` = {i, rs}. Resultat `{bbm:1,n,rs:[…+sc]}`,
    score = summan; resultatrutan har tabell per vers (✅❌ + 🎯 / avstånd). `bbRes1()` = en vers.
  - ⚡ Live bäst av N (`duell7.sql`, körd 2026-12-09):
    kolumner `round`, `c_wins`, `o_wins`; `duel_move(..., p_round)` ignorerar drag från förra versen. Först rätt tar versen, missar båda
    tar flest poäng (lika = ingen). Först till n/2+1, annars efter n verser flest vunna (lika = oavgjort). Ny vers: allt nollställs,
    `started_at` = now()+6 s. Klienten (`duelNewRound`) visar "Du tog versen! · Du 1 – 0 Oskar · Vers 2 av 3" i nedräkningen (`#dcMsg`),
    ställningen står vid motståndarens namn. Resultat "Du vann 2–1!".
- 💬 Viskleken: Omgångar 1/2/3 i lobbyn (`opt`, `d.round`/`d.rounds`, använda verser i `secret.used`, `step` fortsätter räkna uppåt).
  Övriga lekar hade redan val: Sist kvar 10/15/20 frågor, Bluffversen 3/5/8 rundor, Tidslinjen 6/10/15 kort. Rita live: 1/2/3 varv.

## 2026-12-09 – 🏅 Femkampen + hårdare minus i 🕵️ Vem är jag? (direkt i vanliga, `femkamp.sql`)
- 🏅 Femkampen = duell utan tid med kind `fem`: 5 olika lekar i rad, samma frågor för alla, länk `?duell=KOD` (samma länk-/kopiesystem som
  andra dueller, "Utmana fler" fungerar). Nås överst i 🎲 Lekar och via kortet i duellmenyn → `femBuild()` (i `#lekScr`): 5 platser med
  "Byt ›" (väljer bland `FEMT`: 📖 vers, 🎨 rita, 🗺️ karta, 🔖 bokmärke, 🕵️ vem, 🌫️ ord, 🔢 tal), 🎲 Slumpa, ↺ Standard (`FEM_DEF` = vers, rita,
  karta, bok, vem; valet sparas i `vjb_fem_s`). "📨 Skapa och skicka länken" → `femCreate`: `fem_sketch` (2 skisser av olika personer, inte
  ens egna) + `femMake` väljer frågorna → `duels.cfg = {v:4, s:[lekar], x:[frågor]}` (index i VERSES/DG_PLACES/DG_PERS/DG_TAL, skiss-id).
- Spelas i `#dgScr` med duellmotorn: `femPlan(cfg)` → `DG.plan/ft/fs` (karta = 2 frågor: 1 Israel + 1 Bibelns värld), `dgRound` väljer lek per
  fråga, `DG.cx` = frågan som visas, `dgPos()`/`dgKick()` ger "Lek 3/5"/"PLATS 1 AV 2". Nya delar: `femVers` (som huvudspelet: rutnät,
  boklista med spärrade böcker, knappsats, TIDIGARE/SENARE), `femBok` (Blint bokmärke via `BBX` – bb*-funktionerna och `renderStep` tar
  state/ruta ur `BBX` när den finns), `femRita` (spelar upp skissen via `sketch_get`; egen/borttagen skiss → nästa id, annars 50 p).
- Poäng (max 100 per lek, `femPts`): vers 100/80/60/40/20 (miss: 10 om rätt bok), rita 100 − 1,5 p/s (min 10; 60 s = 0), karta 50 per plats
  (halva `mapPts`), bokmärke rätt bok 40 + kapitel 30 + exakt vers 30 (annars 20 − 2 per vers ifrån) − 5 per miss, vem 100/90/…/30 − 20 per fel,
  ord 105 − 5·ord, tal som i duellen. Resultat `{dg:1,rs:[…{t,pts}],tot}`, tabellen via `femRowLbl`/`femCell`.
- 🕵️ Vem är jag? v4 (`dgV4()` = `DUEL.cfg.v>=4`; nya Vem-dueller skapas med `p_cfg {v:4}`, utan SQL:en skapas de som förut): **−20 p per fel
  namn och man kan hamna under 0** (även om man ger upp: −20 × antal fel). Röd ruta "⚠️ Obs! Du förlorar mycket på att gissa fel" + raden
  "Rätt: +X p · Fel: −20 p · Du har: Y p". Gamla dueller har kvar −5.
- 🏆 Ställning mot de andra (Vem är jag? och Femkampen): efter varje person/lek sparas poängen per fråga (`duel_progress` → `c_prog`/`o_prog`)
  och `duel_board` hämtar alla som kört samma utmaning (samma challenger/kind/verse – bara namn + poäng, aldrig svaren) → rutan `#dgStand`
  (`dgStandRender`, "Du 140 · Oskar 110 (2 av 3 klara)") och "ALLA SOM KÖRT" i resultatrutan (`dgAllRender`, uppdateras när duelPoll går).
- `femkamp.sql` (innehåller också `duel_submit` från duell5.sql): kolumner `duels.cfg`, `c_prog`, `o_prog`; `create_duel(..., p_cfg)` (kind `fem`),
  `get_duel` (= duell7 + `cfg`), `duel_clone` (tar med cfg/c_prog), `duel_progress`, `duel_board`, `fem_sketch`, `sketch_get`. Utan SQL:en:
  Femkampen säger "inte igång än", Vem är jag? blir som förut och ställningen visar bara dig.
- Live-version av Femkampen: byggd 2026-12-10, se ⚡ Femkampen live nedan.

## 2026-12-09 – Reklam på startsidan (direkt i vanliga, ingen flagga)
- Längst ner på startsidan (`#homeAds`, `renderHomeAds`, ovanför "Klistra in inbjudningslänk"): rubrik "ANNONSER · EXEMPEL" + en liten svep-rad
  (`.hads`/`.hadc`) med alla tre `ADS`, Valters rabalder först. Valter har egen logga `KART_LOGO` (SVG: rutflaggsring, gul botten, röd gocart som
  guppar, snurrande hjul, fartstreck och rökpuff; stilla vid prefers-reduced-motion). Loggan används också i `adHtml()` (4:e fältet i `ADS`).

## 2026-12-09 – 🎮 Pågående spel på startsidan (direkt i vanliga, `oppna.sql`, körd 2026-12-09) – ersatt 2026-12-10 av ⚔️ Pågående dueller (se nedan)
- `#openGames` direkt under Spela dagens vers: bara 🏅 Femkampen (sedan 11:30) från de senaste 3 dagarna, max 4 rader (`renderOpen`,
  `openGroups`). Varje rad: typ + "från X" om någon annan utmanat, "Din tur!" och ställningen ur `duel_board` (🥇 Du 165 p · Oskar 140 p ·
  ⏳ Valter spelar), hämtas var 30:e s (`OPEN_B`). Tryck → `acceptDuel`. `my_duels` (oppna.sql) skickar nu `verse` och tar 30 rader, så kopior
  av samma utmaning (samma utmanare/typ/frö) blir en rad.
- Femkampens resultatruta: tabell med en kolumn per spelare (`femTable`, poäng per lek ur `duel_board`, bäst per rad grön, "…" = inte där än,
  totalt + "spelar"). Ritas om när `dgBoardLoad` hämtat (`dgAllRender` → `#femTbl`); "Alla som kört" visas inte för fem.

## 2026-12-09 kväll – 👑 Sist kvar: ingen åker ut + Anton pratar med en spelare per fråga + musik hela spelet (direkt i vanliga, ingen SQL)
- **Ingen åker ut.** Rätt svar = 100–10 p efter tid (som förut), fel svar = −10 p (`QZ_MINUS`), inget svar = 0 p. `lek_set` klarar minus (−100…100).
  Liven ändras inte längre (`d.lives` ligger kvar på 3 så gamla appar inte visar fel), `alive` = alla, `outNow` = [], `final` = sista frågan.
  Vinnare = flest poäng. Pallarna: rätt = jublar, fel = ledsen, inget svar = står still. Inga hjärtan på storskärmen/i 2D. 2D: "✅ Rätt! +93 p",
  "❌ Fel · −10 p", "⏱ Du hann inte svara – 0 p". `lekGain` visar minus ("Du −10"). Regeltexter (startkortet, lobbyn) uppdaterade.
- **Anton pratar med EN spelare per fråga** (`d.spot`, väljs av värden i `qzNext`): turas om bland de som är online, start slumpas (`d.so`).
  Samma för alla – kameran zoomar på den spelaren och Anton säger t.ex. "Åh, Valter! Snyggt! Plus 87!", "Nej, Oskar… Det där får vi be för. Minus 10."
  eller "Hallå, Johan? Sover du?". Utan `d.spot` (gammal värd) som förut.
- Antons regelrad i introt: "Ingen åker ut ikväll! Ju snabbare du svarar rätt, desto fler poäng – men fel svar kostar tio poäng." – nyckel
  `regler_poang` (ingen ljudfil än, bara text; gamla `regler.mp3` säger "tre liv" och spelas inte längre).
- 🎵 **Musik (`SND`, ersätter `smkMusic`)**: `ljud/smink.mp3` går under HELA spelet: sminkrummet 0,16 → upp till 0,24 när alla går in →
  0,05 under Antons hej → 0 under jingeln → 0,07 resten av spelet (även resultatet). Stoppas när man stänger, går ur appen eller trycker 🔇.
  Jingeln har ett eget ljudspår: 0,75 (förut 1) och tonas ut de sista 1,5 s. Volymen styrs med Web Audio (GainNode) så den fungerar även på
  iPhone (där `audio.volume` inte går att ändra). Ljudet startas/låses upp vid tryck (`pointerdown`) – iPhone kräver det.
- 👴 **Pelle** (`q3dPelle`, `GUEST.pelle`: flint, vitt skägg, svart kavaj + svart t-shirt): i varje spel – `d.pelle` = fråga 2–9 som inte ligger intill Leon (3) eller
  Nova (6) (`qzPelleR`; 10 frågor → 8 eller 9). Visningen blir 20 s med `pelleAt` (= +5 s, efter Antons replik): Pelle går ut ur tunneln till Antons sida,
  "Hej Anton! Bara så alla vet: FFS betyder Fria Församlingar i Samverkan – inget annat! 😄", sen "”När pingstdagen kom var de alla samlade på samma plats.”
  Apg 2:1 – precis som ni ikväll!" med handen på Antons axel (`q3dReach`: tvåledad IK i framplanet mot Antons axel), Anton: "Haha! Tack, Pelle!" – Pelle går ut.
- 🟡 **Lukas** (`q3dLukas`, `GUEST.lukas`: snaggad, senapsgul tröja): när någon svarat fel (helst den Anton pratar med, annars en annan = `d.lukP`) kommer han
  springande till den spelarens pall, viftar med pekfingret: "Läs din bibel mer, X! 📖" och springer ut. Max `QZ_LUK` = 2 gånger per spel, minst 3 frågor
  emellan (`d.lu`, `d.luR` – OBS `d.lk` är Leons hyss), inte samma fråga som Leon/Nova/Pelle och inte sista frågan. Ersätter Antons kommentar (`cm`) den frågan.
  `lukAt` = +4,9 s. 2D-läget visar en textrad för båda. Gästernas hjälpfunktioner: `q3dGuest`, `q3dGWalk`, `q3dStill`, `q3dReach`.
- `q3dSay(txt,ms,key,who)` – `who` = talarens namn i pratbubblan (standard Anton). Gästerna har inget ljud.
- Test av 3D här: three.js r128 hämtas med `git clone --depth 1 --filter=blob:none --sparse --branch r128 https://github.com/mrdoob/three.js` (cdnjs är blockerat i testmiljön)
  och serveras lokalt; Chrome med `--use-angle=swiftshader --enable-unsafe-swiftshader`.
- Testat i headless Chrome mot låtsas-Supabase (2D-läget, three.js nås inte från testmiljön): 10 frågor, ingen ute, minus, spot turas om, vinnare, musiknivåerna.

## 2026-12-09 kväll 2 – gästerna (direkt i vanliga)
- 🚗 Leon bajsar inte längre: hyss 0 = kör in i en leksaksbil (`q3dLeonCar`, `L.car`), varv runt Anton, "Tut tut!". Kameran under Leon alltid högt uppifrån (`q3dLeonCam`).
- 👴 Pelle kommer alltid efter fråga 1 (`qzPelleR`). Nytt skämt "på våra möten säger vi inte amen – vi säger AAAAMEN!" (armarna upp), visningen 23,5 s.
- 🟡 Lukas heter "Lukas Gniste" och har prästdräkt (svart + vit prästkrage, `q3dCollar`, `GUEST.lukas.priest`): Anton ropar "Och där kommer Lukas Gniste!", gul namnskylt (`Z.nmEl` via `q3dTag`), kameran visar när han kommer in. Pelle har också skylt.
- Barnen (`qzKids`): ett av tre per spel efter fråga 3 – Leon (`d.leon`), Nova (`d.nova`) eller båda hjular över scenen (`d.hjul`, `q3dHjul`, visning 17 s, kamera uppifrån).
- 41 nya frågor i `SQ` (q102–q142, utan inspelning), bl.a. sifferfrågor (5 000 män, 12 korgar, 30 silvermynt, 153 fiskar).

## 2026-12-09 kväll 3 – Rita & gissa live: nya förslag + "Vill inte rita" (direkt i vanliga, `rita10.sql`)
- 36 nya berättelser sist i `RSTORY` och `RSTORY_BOOK` (index 36–71: duvan, Isak, Esaus soppa, Faraos kor, grodor, guldkalven, stentavlor,
  kopparormen, Rahab, Rut, Samuel, Davids harpa, Salomos dom, Karmel, Naaman, Ester, ugnen, handen på väggen, dopet, fiskafänget, stormen,
  taket, palmer, fottvagningen, sista måltiden, korset, himmelsfärden, Petrus i fängelset, jordbävningen, ormen på Malta, senapskornet,
  ljuset under skäppan, barnen, Moses händer, nålsögat, skapelsen). `RS_OLD`=36.
- Förslagen (`rsPick`, båda lägena): nya först, nyligen visade sen (`vjb_rita_seen`, 50 senaste), de gamla 0–35 sist (visas i praktiken inte).
  Bokläget använder också bara berättelserna (de gamla `RPROMPTS` 0–109 visas inte längre).
- Välj-fasen: knapparna "🔀 Andra förslag" och "🙅 Jag vill inte rita". I ritverktygen är "✓ Klar" bytt mot "🙅 Vill inte rita".
  Båda kräver två tryck (`drawSkip`) → `draw_skip` (rita10.sql): raderar rundans drag och går till nästa tecknare utan visning.
  Utan SQL:en: i ritfasen `draw_finish` (visar svaret), i välj-fasen en toast.

## 2026-12-10 – Rita & gissa: 72 nya berättelser (direkt i vanliga, ingen SQL)
- `RSTORY`/`RSTORY_BOOK` index 72–143 (regnbågen, Lots hustru, Jakob brottas, manna, vatten ur klippan, jättedruvorna, Arons stav, Gideons fäll,
  Simsons rävar, Jonatans pilar, David dansar, änkans olja, Mordokai på hästen, Nehemjas mur, myran, glödande kolet, örnar, krukmakaren, torra ben,
  plogbillar, Gabriel, herdarna, gräshoppor, frestelsen, bergspredikan, liljorna, bjälken, tullhuset, såningsmannen, tio jungfrur, Judas kyss,
  Pilatus, Jairus dotter, Bartimaios, änkans skärv, Marta & Maria, fåret, myntet, tio spetälska, Getsemane, Emmaus, piskan i templet, Nikodemus,
  Betesda, vinstocken, törnekronan, Tomas, frukost på stranden, etiopiern, korgen genom muren, Petrus duk, Lydia, Eutychos, vapenrustningen,
  dörren i Upp 3:20, pärlportarna m.fl.). Alla referenser kontrollerade mot `counts` i data.json (engelsk versnumrering, t.ex. 1 Sam 24:4).
- `rsPick`: 0–35 sist (+4), 36–71 (`RS_NEW`=72) lite efter (+0,5), 72+ först.
- ⌨️ Skriv-läget med mobilens tangentbord (2026-12-10, Henrik valde mobilens tangentbord framför ett eget): när `#drIn` har fokus och `visualViewport`
  är >120 px lägre än innan får `#drawScr` klassen `kb` (`drKb`, körs vid vv resize/scroll, focusin/out och varje `drawRender`): skärmen = synliga ytan
  (top = `vv.offsetTop`, höjd = `vv.height`), gissningsrutan längst ner precis ovanför tangentbordet, teckningen krymper så den får plats, spelarraden blir en
  rad (svep), "Vad ritar …", flödet och standardhinten döljs (fel-/"Menade du"-hinten visas mellan teckningen och rutan).

## 2026-12-10 – 🎲 Lekar-menyn: Rita & gissa först, Sist kvar med bild, Tidslinjen borta (direkt i vanliga, ingen SQL)
- Live-listan under Femkampen: 🎨 Rita & gissa (`#lkRita` → `drawNew()`, nytt rum + länk) → 👑 Sist kvar → 🎭 Bluffversen → 💬 Viskleken (`LEK_MENU`, `lekMenuKeys()`).
- Sist kvar är ett stort kort (`lekQzCard`, `.qzfeat`): skärmbild ur 3D-studion överst (`sistkvar.jpg` i roten, 800×356, tagen i headless Chrome mot
  låtsas-Supabase), gul etikett "⭐ Roligast tillsammans", röd etikett "📺 TV-STUDIO I 3D". Bilden döljs om den inte laddas.
- 📜 Tidslinjen visas inte längre i menyn (koden/`LEKAR.tid` finns kvar så gamla rum går att spela klart). Startsidans Lekar-text följer samma lista.

## 2026-12-10 – 🏆 Ställningsremsa i spelvyn (direkt i vanliga, ingen SQL)
- `#standStrip` under `#rounds` i dagens/gruppens verser (`stripOn()`: MODE day|group; 🏆-knappen döljs där, finns kvar i maraton).
  Namnbubblor (förnamn + poäng idag) för alla i gruppen (även de som inte spelat, 0 p), sorterade; utan grupp Hela Sverige idag.
  Tunt streck i 5 delar under varje bubbla: grön = klar vers, guld = din pågående, grå = ej spelad; ✓ när alla klara (`stripRows`/`stripRender`).
  Din bubbla "Du" ligger fast till höger (sticky) – fler personer → svep. Raden under: `standGap` ("Du är 4:a · 90 p efter Valter").
  Klar vers → remsan blinkar och visar "↑ 2:a · +80 p" i 4,5 s (`STRIP.last`). Tryck på remsan → hela listan (`openStand`).
  Andras poäng hämtas (`standFetch`) när en vers laddas/klaras (högst var 20:e s), var 45:e s och när appen kommer tillbaka.

## 2026-12-10 – ⚡ Femkampen live (direkt i vanliga, `lek3.sql`)
- Lekar-menyn: kortet "⚡ Femkampen live" (`#lkFemL` → `lekNew("fem")`) direkt under 🏅 Femkampen. Lekar-rum med game `fem` (`LEKAR.fem`), länk `?lek=KOD`.
- Lobby (`fmlRender`): värden väljer 5 lekar (Byt › / 🎲 Slumpa / ↺ Standard, `d.s`, sparas i `vjb_fem_s`), minst 2 spelare (admin/testare ensam).
- Start (`fmlStart`): `fem_sketch` + `femMake` → `d.cfg` (samma frågor för alla), `d.seed` = frö för Vem är jag?. Per lek j: fas `pre` (nästa lek + ställningen, 6 s första / `FML_PRE`=9 s)
  → fas `play` (tidsgräns `FML_SEC`: vers/karta/bok/vem 120 s, ord 100, rita 80, tal 32). Spelas i `#dgScr` (klass `fml`, z-index 73) med duellmotorn via ett låtsas-`DUEL` med `live:1`
  (`fmlEnsure`/`fmlPlay`); `dgNext` → `fmlSend` (lek_move `{j,pts,fin}` efter varje fråga, så halvklara lekar räknas), `dgRound` lämnar när leken är slut (`fmlLeave`), ✕ = tillbaka till rummet
  ("▶ Fortsätt leken"), klockan i duellhuvudet (`#fmlClk`). Klar → "🏆 Se ställningen" / "✓ Klar · +X p – väntar på …".
- Värden (`fmlNext`): går vidare när alla online har `fin` (+2,5 s) eller tiden är slut; summerar i `d.tot` / `d.tab` (poäng per lek) + `p_add` (servern klipper ±100). Resultat: tabell per spelare med poäng per lek, "Spela igen" behåller lekarna.
- Utan `lek3.sql`: "Leken är inte igång än (lek3.sql)". Testat i headless Chrome med låtsasrum (lobby → pre → play → ställning → nästa lek → resultat).

## 2026-12-11 – 📺 TV-läge (direkt i vanliga, ingen SQL)
- Länk: `https://kinghenrik98.github.io/Versjakten/?tv` – öppnas på datorn som sitter i TV:n (HDMI/Chromecast). `TVMODE` = `?tv` i adressen.
- TV:n får en egen dold profil `__TV` (📺, skapas med `save_profile` första gången). All lagring på TV:n har prefixet `tv_` (`stk()` i `store`), så datorns vanliga
  inloggning rörs inte. Profiler som börjar med `__` är dolda överallt (`hidden`), `pName` visar `__TV` som "TV:n".
- TV-hem (`tvHome`): 👑 Sist kvar / ⚡ Femkampen live (+ "Fortsätt i rummet"). Val → helskärm (`tvFs`, även tangenten F) + skärmen hålls vaken (`tvWake`, Wake Lock) → `lekNew`.
- TV:n är värd men INTE spelare: när rummet skapats skriver TV:n `data.tv` = sitt id. `lkTvStrip` (i `lekPoll`) tar bort TV:n ur `players`/`done`/`moves` hos alla,
  och `lekSet` skickar alltid med `data.tv` (även om en mobil tar över som värd). Allt annat (lekHost, qzNext, fmlNext) fungerar som förut.
- TV-lobbyn (`tvWrap` i `lkShow`): vänster stor kod + QR (qrcode-generator 1.4.4 från cdnjs, länk `?lek=KOD`) + adressen; höger vanliga lobbyn (värden väljer antal/lekar och trycker Starta med musen).
- 👑 Sist kvar på TV:n: 3D-studion i helskärm hela spelet (`qzintro`-klassen även i ask/show), `tvQzBody`: "📱 Svara på mobilen!" + vilka som svarat (`tvWho`, uppdateras i `lekTick`),
  i visningen rätt svar + poäng + ställningen (`tvBoard`). Ljudet (Anton, musik, jingel) kommer från TV:n. Liten kodbricka nere till höger (`tvcodeS`).
- ⚡ Femkampen live på TV:n (`tvFemPlay`): TV:n spelar inte – visar leken, stor klocka, vilka som är klara + poäng (TV:n är värd och ser allas drag) och ställningen mellan lekarna.
- Mobilen i ett TV-rum (`lkTvPhone()`): inget ljud (`store.get("vjb_mute")` ger 1), ingen 3D (`q3dOk`) utom i sminkrummet tills man tryckt Klar (`lkTvSmink`); svarsknappar i 2D.
  Gästernas 2D-texter (Leon, Pelle …) visas inte på mobilen (`q2dTxt`). Intro: "📺 Titta på TV:n".
- Gå med med kod: ruta "📺 Spelar ni på TV?" på startsidan (`#tvJoin4` under Duell/Lekar/Rita) och överst i 🎲 Lekar (`tvJoinHTML`/`tvJoinWire`) → `lekJoin`. QR/länk går via namninloggningen.
- Nya spelare som saknas i `PROFILES` hämtas när de dyker upp i ett rum (`lkProfMiss`), så namnen syns direkt även för profiler skapade samma kväll.
- Testat i headless Chrome mot låtsas-Supabase (TV 1920×1080 + 2 mobiler): lobby med QR, gå med med kod och länk, sminkrum → studio → fråga → visning → resultat; Femkampen live lobby → pre → play → ställning → slut.
- Publicerat med vanlig `git push` från molnet (fungerade 2026-12-11 när repot lagts till med skrivrätt).

## 2026-12-14 – Rita & gissa live: böjningar, inga upprepade förslag, svårighet (`rita11.sql`)
- Skriv-läget godtar böjningar: `wStem` tar bort ändelser (`W_SUF`: -en, -et, -na, -erna, -arna, -iska, -isk …, Ä→A/Ö→O så händer = hand, fötter = fot) och `wCloseS`
  jämför stammar i `drawCands`. "Etiopiska hovmannen" → ETIOPIER, "fötterna" → FÖTTER, "tullhuset" → TULLHUS.
- Förslagen upprepas inte i rummet: tecknaren hämtar rummets redan visade förslag (`draw_offer(p_ids:[])`, bara tecknaren får svar) och skickar upp sina 3
  (`draw_rooms.shown`, 300 senaste, följer med "Spela igen"). `rsPick(n,ex,room)` lägger rummets visade sist.
- Svårighet: `RS_LVL` (en siffra per `RSTORY`-index, 1 lätt / 2 medel / 3 svår – FYLL PÅ SIST). Förslagen = en lätt, en medel, en svår (`lvlTag`).
  Poäng: medel 1,5×, svår 2× för gissaren; tecknaren 25 → 37/50 per rätt. Servern: `draw_rooms.lvl`/`lvl_round`, `draw_pick`/`draw_pick_word` med `p_lvl`
  (anropar de gamla och sätter lvl), `draw_pts` multiplicerar och ger tecknaren tillägget. Etiketten visas bara om rita11.sql finns (`DRAW.lvlOn`).
  Gissarna ser svårigheten först vid visningen. Utan SQL: som förut (`drawPickRpc` faller tillbaka).

## 2026-12-14 – Startsidan: dueller som en knapp, TV-koden längst ner (direkt i vanliga, ingen SQL)
- `#openGames`: bara knappen "⚔️ Visa alla dueller (N) ›" (`.ogallb` → `openMyDuels`) + "Senaste duellen" = den med senaste `t` ur `openGroups()` (✕ döljer som förut).
- `#invBox4`: bara den nyaste inbjudan (`DUEL_INV[0]`) + "+ N inbjudningar till ›" som fäller ut resten (`INV_ALL`, max 8).
- "📺 Spelar ni på TV?" (`#tvJoin4`) ligger sist på startsidan (efter annonserna och Klistra in inbjudningslänk).

## 2026-12-15/16 – Betan tillbaka: lättare för nya + en Lekar-sida för allt, ⚙️ i stället för meny (LANSERAT i vanliga 2026-12-16, ingen SQL)
**Lanserat i vanliga 2026-12-16 ca 10:45 (Henrik: "Lansera betan!"):** flaggan `NEW5` = true i båda styr allt nedan. Bara betan har kvar: testraden
(🧪 Testa som ny, ↺ Nollställ dagens vers), inga sparade poäng och egen lokal status (`SKP` = `vjbB_`; flaggorna `BK` = `vjbB_` i betan, `vjb5_` i vanliga).
I vanliga sparar lätt läge poängen (`ezEnd` → `saveScores`/`saveGroupScores`): `submit_score` får `p_attempts` 0 och tom `p_guesses` – inte bekräftat mot riktiga
databasen (kolla att en lätt läge-poäng syns på topplistan). Snabbquiz, Ordningen, Veckans bok och Utbildning nås inte längre någonstans; Viskleken bara via länk.
Bakgrund: Henriks största problem = nya tycker det är för svårt (66 böcker + bara tidigare/senare → 5 gissningar räcker inte utan bibelkunskap), och Duell/Lekar är förvirrande.
- Betan: `build_beta.py` bygger `beta_index.html` → `beta/index.html`. **Sparar inga poäng**: `saveScores`/`saveGroupScores`/`postResult` hoppar över när `IS_BETA`.
  Egen lokal versstatus (`SKP` = `vjbB_` i `skey`/`gkey`) så vanliga versionens dag inte påverkas (samma inloggning, `vjb_profile` delas). Dueller, lekar och maraton sparas som vanligt.
  Rad överst på Hem/Jag (`vSwitchHTML`, `.b5bar`): Vanliga versionen · Admin · 🧪 Testa som ny (`vjbB_asnew`: ingen grupp, räknas som ny) · ↺ Nollställ dagens vers (`b5Reset`).
  Vanliga mallen visar länken Beta för admin/testare (kommer ut först när vanliga publiceras nästa gång).
- Dagens vers (blocket "BETA 2026-12-15" sist i mallen + små krokar märkta `IS_BETA`):
  - Spärr: kapitel/vers som inte finns godtas inte (`submit`, toast "Psaltaren har 150 kapitel"). Raden under rutnätet (`#tipBox`, `tipRender`) visar
    "Jeremia har 52 kapitel" / "Jeremia 32 har 44 verser". Gäller alla lägen med rutnätet.
  - 💡 Ledtrådar (`tipsOn()`: MODE day och inte med i någon grupp – Henriks val): efter 1:a missen testamente + bokgrupp (`BGROUPS`; `possibleBooks` spärrar
    böcker utanför gruppen), efter 2:a kontextraden (`notes`).
  - Poäng vid miss (dag/grupp): rätt bok + kapitel 15, rätt bok 10, rätt kapitel eller vers i fel bok 8 (förut 8/5/8). Värdena finns i `submit_score`-listan (poang_80.sql).
  - Ställningsremsan dold tills man klarat sin första vers (`isNewP`).
  - 🟢 Lätt läge (`ezOpen`, `#ezScr`): dagens vers som Blint bokmärke ensam via `BBX` (`tries: EZ_TRIES` = 5 per steg, `bbTries()`). Poäng `ezPts`: exakt vers
    40/35/30/25/20 efter antal missar (≤1/≤3/≤5/≤8/fler), rätt kapitel 20 (högst 2 verser ifrån) eller 15, rätt bok 10, annars 0.
    Sparas som `{guesses:[],done,won,points,ez:{stage,miss,dist,marks}}` i `skey(0)`. Knapp i spelvyn före första gissningen (vers 1, även i grupp).
    Vid lansering får `submit_score` `p_attempts` 0 och tom `p_guesses` (SQL:en i repot har ingen spärr mot det – inte provat mot databasen).
  - 👋 Ny spelare (`isNewP()`: inga poäng sedan förut och ingen klar vers): verskortet överst = "Ny här? Börja i lätt läge … Testa en vers →" + länken
    "Hoppa över – vanliga läget". Efter versen: "⚔️ Utmana en vän!" (`ezChallenge` → `createDuel(null,"steg",1)`, länken skickas direkt) i resultatet och som
    kort på startsidan (`#chal5`, tills man använt det eller har en duellmotståndare).
- **Ändrat 2026-12-16 (Henrik gillade inte Ensam/Tillsammans-flikarna):** ingen meny längst ner i betan (`NAV_SCREENS` tom) – ⚙️ uppe till höger på startsidan
  (`#homeAv`) går till Jag, som har ← till startsidan. Startsidan har kvar rutorna ⚔️ Duell / 🎲 Lekar / 🎨 Rita & gissa + barn som i vanliga.
  🎲 Lekar öppnar EN sida med allt (`s-games`, `renderGames`, listan `g5List()`; `lekMenu()` → `go("games")`): varje lek har etiketterna 👤 Ensam och/eller
  👥 Tillsammans (+ 📺 TV), filter överst Alla / 👤 Ensam / 👥 Tillsammans (`G5F`, `vjbB_gf`). Tryck: en väg → direkt; flera → rutan "Hur vill du spela?"
  (`g5Go`, `#g5Modal`: 👤 Spela ensam / 📨 Utmana en vän / ⚡ Spela samtidigt). Var hände det? = duell + Öva på kartan, Rita & gissa = skisser + live,
  Femkampen = länk + live. Duelltyper öppnar duellrutan med bara den typen (`DM_ONE`). 💛 Känner du dig nere? ligger i Jag.
  **Henriks ordning 2026-12-16 (em):** 0 till 1000 överst → Sist kvar → Blint bokmärke (liten bild, `G5_PIC_STEG`, fältet `pic`) → Rita & gissa → Var hände det? →
  Femkampen → Versduell → Vem är jag? → Maraton → Färre ord sist. Borttaget ur Lekar-sidan: Viskleken (går bara via länk), Snabbquiz, Ordningen, Veckans bok,
  Utbildning (de fyra nås inte alls i betan nu), barn, Mina dueller och TV-koden (ligger på startsidan). Startsidan i betan: "⚔️ Mina dueller" = de två senaste
  (`renderOpen`) + "Visa alla dueller (N)", och raden 🏃 Maraton (`#mara5`) under Duell/Lekar/Rita. Nybörjardelen (Testa en vers, lätt läge, Utmana en vän) är kvar – den tyckte Henrik var bra.
- I mallen för båda (ute i vanliga först vid nästa publicering): `vq()` – inga dubbla citattecken runt verser som börjar/slutar med ” (76 verser);
  resultatrutan säger "av 80 möjliga" (stod 150).
- Nästa gång något byggs i betan: gör som här – bakom `IS_BETA`, och vid lansering byts villkoret mot en flagga som är true i båda (inte i `SKP`, `saveScores`,
  `saveGroupScores`, `postResult`, `vSwitchHTML`, `asNew` och `beta/`-länkarna).
- Testat i headless Chrome mot låtsas-Supabase: ny spelare → Testa en vers → resultat → Utmana en vän (create_duel steg), ledtrådar/spärr/poäng utan grupp,
  gruppmedlem utan ledtrådar, lätt läge i grupp → vers 2, Lekar-sidan (filter, välj-rutan, alla lekar öppnas), ⚙️ → Jag → ←, och att vanliga bygget är oförändrat (3 flikar, sparar poäng, inga ledtrådar).
  Inte provat: riktig databas, riktig telefon, dra med fingret på staplarna i lätt läge (bara knapparna/funktionen).

## 2026-12-16 kväll – gruppchatten borta, WhatsApp i stället (direkt i vanliga + beta, ingen SQL)
- Flaggan `NOCHAT` = true: Chatt-fliken i gruppsidan döljs, `openGroup(...,"chat")` → Verser, `unread()` ger alltid false (inga röda prickar/"nytt i chatten").
- Resultatrutan efter gruppens 5 verser: grön "💬 Dela resultatet i WhatsApp" (`waUrl(shareResultText(gid))` = wa.me/?text=…, man väljer gruppen i WhatsApp)
  i stället för chattkortet och "Utmana med ditt resultat". Gruppsidan (Verser) har samma gröna knapp när man spelat minst en vers.
- Texter: "Resultat & chatt" → "Resultat", startsidans "till chatten" → "se resultatet"; klick på klar grupp öppnar resultatet. Chattkoden/tabellerna finns kvar (NOCHAT=false tar tillbaka).

## 2026-12-17 – ⚔️ Tidernas krig (LANSERAT i båda 2026-12-17 ca 18:00, flaggan `NEWTK`, ingen SQL)
Henriks idé: actionläge i Flash-stil efter Age of War, utan frågor. Arbetsnamn "Tidernas krig" (`NAME` överst i `src/tk.js`).
- **Egen fil `src/tk.js`** – `build_beta.py` lägger in den på platsen `__TK__` i mallen (före start-blocket). Öppnas med `tkOpen()`.
  Kortet ligger först på Lekar-sidan (`g5List`, id `tk`, flaggan `NEWTK` = true i båda).
- Liggande läge: appen är låst i stående (manifestet), så scenen `#tkSt` vrids 90° med CSS när skärmen är stående (`fit()`), man vrider bara mobilen
  (toppen åt vänster). Vrider telefonen själv till liggande används det som det är. Android-bakåt: `#tkScr.on` i `bkHandle` (✕ = paus under match).
- Spelet: din bas till vänster, fiendens till höger, en bana (840 enheter bred, ingen scroll). Köp 3 sorters soldater per tid (närstrid, avstånd, tung),
  torn (2 platser, byter ut äldsta), specialare (70 s omladdning), ⭐ NÄSTA TID när XP-mätaren är full.
- **Kampanj, 8 fiender i rad** – när fiendens bas faller kommer nästa. Sista basen = seger. Egen bas faller = förlust.
  Du (`P`): Urtiden/Sets släkt → Noas tid → Abrahams → Moses → Josuas → Domarnas → Davids → Kungarnas tid.
  Fienden (`E`): Kains släkt → Nimrods folk → De fyra kungarna → Egypten → Kanaaneerna → Midjaniterna → Filisteerna (Goliat kommer efter 16 s) → Assyrien och Babylon.
  Specialare: Kerubens svärd, Floden, Eld och svavel, Hagel och eld, Basunerna (knuff), Facklor och krukor (lamslår), Davids slunga (5 starkaste, fäller Goliat direkt), Herrens ängel.
- **Balans, tredje varvet 2026-12-17 kl 18:45, justerad kl 19:10** (Henrik: först alldeles för lätt, sen fortfarande för lätt; ville att datorn skickar gubbar hela tiden, kortare bana och stressen från Age of War när fiendens bas uppgraderas före en). Nu (`DIFF`, `SC` styrka, `CO` kostnad, `UT` enheter):
  - **Kortare bana**: `W` = 700 (var 840), figurerna blir större. Bakgrunden ritas 840 bred (`BW`) och beskärs. Sparade matcher från annan banlängd kastas (`G.w`).
  - **Datorn köper hela tiden** (ingen våg/spar-logik): inkomst `AIINC`·`CO`·`inc` (Lätt 0,9 / Medel 0,97 / Svår 1,03 – **mycket känsligt**: 0,9 → boten vinner alltid, 1,14 → förlorar på 2–3 min), halv fart första 90 s, och sista fienden tröttnar efter en minut (ner till 60 %) så matchen tar slut. Fiendens enheter ×`k` på Medel/Svår. Gratis torn.
  - **Fienden går själv in i nästa tid** efter `evo` sekunder om basen står kvar (Lätt 120, Medel 105, Svår 90): basen uppgraderas (+15 % liv), starkare enheter, banner "FIENDEN GÅR IN I NY TID!". Högst en tid före dig.
  - **Du byter tid fritt med XP** (`XPN` = 520·`CO`), men högst en tid före fienden (knappen visar "🔒 du leder").
  - **När en bas faller** (`nextEnemy`, körs sist i `tick`): nästa fiende direkt, din armé går hem (60 % av värdet + bonus som guld), +15 % liv på din bas, XP-mätaren fylls (du får alltid gå in i nästa tid när en fiende faller – annars blev man överkörd av nästa), förtrupp `van` + startguld `sg`.
  - **Din inkomst**: `PINC` 6·`CO` per sekund + `BOUNTY` 30 % av fiendens pris per fälld (jämnare – den som ligger under blir inte utan guld). Baserna tål mer: `BHP` 1100·`SC`, `EHP` 720·`SC`·`hp`.
  - Närstrid når 2–3 led (`rng` 38/42); upp till 4 försvarare får trängas i porten; skada på en enhet i sin egen port går till hälften vidare till basen.
  - Simulerat med en enkel bot (`node`: `require('./tk.js')` ger `newGame/step/buy/turret/special/evolve`): Lätt vinst varje gång (ca 12 min, basen ner till 40–100 %), Medel ungefär 6 av 10, Svår nästan alltid förlust för boten (ofta redan efter 2–4 min).
    **Inte provspelat av en människa efter ändringen** – balansen är fortfarande en gissning. Lättast att skruva på: `inc`/`evo`/`k`/`hp`/`van` i `DIFF`, `PINC`, `BOUNTY`.
    Tidigare varv som inte höll: guld +125 % per fälld + fienden starkare över tid (körde över allt), sen vågor + "samma tid på båda sidor" + avtagande inkomst (för lätt, datorn stod still mellan vågorna).
- Specialaren försvagad 2026-12-17 kl 19 (Henrik: den gav en jättefördel): skada `SPDMG` 48·`SC` (var 95 – då dog allt utom de tunga och man fick guld + XP för alla), omladdning `SPCD` 70 s (var 55). Nu dör avståndsenheterna, närstrid överlever skadade.
- Priset på knapparna är svart när man har råd och rött när det är för dyrt (`.tkb.poor`, Henrik 2026-12-17); grå knapp = kön full / tornen fulla.
- Sparad match (`vjb_tk_save`, `keep`/`saved`/`resume`, `L.save`/`L.load`): sparas var 2:a sekund under spel, vid paus, ✕, Avsluta matchen och när appen hamnar i bakgrunden.
  Startskärmen visar då "▶ FORTSÄTT · tid · fiende · speltid" (öppnas pausad) + Nytt spel. Tas bort när matchen är slut; Nytt spel skriver över.
- Lokalt: rekord (snabbaste seger per svårighet) `vjb_tk_rec`, svårighet `vjb_tk_diff`, ljud av `vjb_tk_mute`.
- Ljud (2026-12-17 kväll, allt syntat med Web Audio i `snd(k,x)`, volym per ljud i `VOL`): svärdsklang/trästöt efter vapen, pilbåge/slunga, Goliat ryter (`roar`) och faller med jubel,
  horn-fanfarer (`horn`), jubel (`cheer`), eget ljud per specialare. Musik (`music(spår)`, `MUF`, filer i `ljud/` i roten, loop): `tk_meny.mp3` på startskärmen (Henriks Suno-låt, inlagd 2026-12-17, 3:28, 112 kbps, -16 LUFS),
  `tk_musik.mp3` under matchen (saknas än → menylåten fortsätter på lägre volym, .28 mot .5; syntad slinga `muTick` bara om menylåten inte laddats), `tk_slut.mp3` från Filisteerna (Henriks Suno-låt, inlagd 2026-12-17). Tyst vid paus, slut och när appen ligger i bakgrunden. Nivåerna mätta med OfflineAudioContext – **ingen har lyssnat på ljuden än**. Henrik tänker göra musiken i Suno.
- All grafik ritas i canvas (`fig`, `mount`, `head`, `weapon`, `drawBase`, `drawBg`) – inga bilder. Startskärmen visar en låtsasmatch i bakgrunden.
- Idéer: musik, topplista (kräver SQL), två spelare, fler bossar (Farao, Sanherib), namnförslag: Tidernas krig / Släkternas krig / Från Set till Babylon.

## 2026-12-17 – 🎙️ Röstsamtal i rummen (LANSERAT i båda, flaggan `NEWVOICE`, `rost.sql`)
Henriks önskan: slippa ringa upp på WhatsApp när man kör Rita & gissa / Med andra ord på distans.
- Var: 🎨 Rita & gissa live (`DRAW`), ⚡ Femkampen live och 🗣️ Med andra ord med egna mobiler (Lekar-rum, game `fem`/`mao`) – `vcRoom()` ger `r:KOD` / `l:KOD`.
  Inte i TV-rum (`lkTvPhone`), inte på TV:n, inte i Sist kvar (Anton + musik) och inte i "en mobil"-läget.
- Knappen `#vcPill` (rund, bredvid ✕ uppe till vänster, z-index 76): 🎙️ = gå med (frågar om mikrofonen), 📞 + antal och pulserande grön kant = andra är redan i samtalet,
  grön 🎙️ + antal = du är med (tryck → rutan `#vcSheet`: vilka som är med/ansluter, 🔇 Stäng av min mikrofon, 📞 Lämna samtalet). Grön pratbubbla `#vcHint` de fyra första
  gångerna ("Nytt! Tryck här så hör ni varandra") och när någon annan går in i samtalet ("Valter är i samtalet – tryck för att gå med"). Skärmen hålls vaken under samtalet.
- Teknik (blocket "🎙️ Röstsamtal" före `__TK__` i mallen, `vc*`-funktionerna, state `VC`): bara ljud, WebRTC direkt mellan mobilerna (alla mot alla, max 9 – `voice_sync` säger "Samtalet är fullt").
  `vcTick` (var 300 ms) pollar `voice_sync` var 0,6 s under uppkoppling, 1,3 s i samtal och var 5:e s när man bara är i rummet (för att se om andra pratar).
  Den med lägst profil-id ringer upp (`vcOffer`), den andra svarar; hela SDP:n skickas efter ≤1,5 s insamling, sena kandidater skickas efter (`t` = o/a/c, `k` = samtalsnyckel).
  Den som går med ber de med lägre id att ringa upp direkt (`t:"r"`). Tappad/misslyckad koppling (`vcCheck`: failed, >18 s utan kontakt, >8 s disconnected) görs om.
  Lämnar man rummet (✕) bryts samtalet. Utan `rost.sql` syns ingen knapp (`VC.off`), så sidan kan publiceras före SQL:en.
- **Ingen TURN-server** (bara STUN: Google + Cloudflare i `VC_ICE`): på vissa nät (en del mobilnät/företagsnät) går det inte att koppla upp – rutan visar då
  "Det går trögt att koppla upp. Prova att byta mellan wifi och mobilnät." Behövs det: lägg en TURN-server i `VC_ICE`.
- `rost.sql`: tabeller `voice_peers` (vem som är i samtalet, 10 s) och `voice_sig` (meddelanden, 1 min; städas ibland), intern `voice_room` (kontrollerar att man är med i rummet)
  och RPC `voice_sync(p_code, p_room, p_since, p_join, p_out, p_leave)`.
- Testat i headless Chrome med låtsasmikrofon mot låtsas-Supabase: 3 mobiler i ett Rita-rum kopplar upp på ca 3 s och ljud kommer fram åt alla håll, tysta mikrofonen,
  lämna rummet och komma tillbaka (ca 4 s), starta om appen och gå med igen, lämna samtalet, Lekar-rum (mao), ingen knapp i Sist kvar/TV-rum/utan SQL.
  **Inte provat: riktig databas (SQL:en är inte körd i en riktig Postgres), riktiga telefoner, iPhone, olika nät, eko med högtalare.**
- Idéer: röst i Sist kvar (krockar med Antons röst – sänk i så fall musiken), live-duell, Viskleken; "vem pratar"-markering; TURN-server.

## 2026-12-19 – 🚀 Betan = publikt lanseringstest (flaggan `PUB6` = `IS_BETA`, BARA BETAN, ingen SQL)
Henriks plan (Whiteboard "Versjakten – lanseringsplan"): betan byggs nu för test på nya människor → steg 1 hemsida på Google där man kan välja Installera appen →
steg 2 Google Play → steg 3 App Store. Vanliga versionen rörs inte förrän Henrik säger till.
- Startsidan i betan (`home6()`, anropas sist i `home5`): Dagens vers högst upp som förut (ny utan grupp börjar i lätt läge = Gamla/Nya testamentet först),
  direkt under ett stort kort 🎨 Rita & gissa (`#rita6`, `.rita6`, etikett "⭐ MEST POPULÄRT", öppnar samma som `#duo4r`). Rutan Rita & gissa i `#duo4` är dold i betan
  (kvar: Duell, Lekar). Barnkortet (`#kidsRow4.kids6`) har ny text för föräldrar. Annonsrubriken säger "ANNONSER · TEST" i betan.
- 🧸 Versjakten för barn: 🃏 Memory (`KM6` 12 bibelmotiv, 6 par per spel, `m6Start`/`m6HTML`/`m6Tap`, vyn `mem6`, ⭐ 3/2/1 efter ≤10/≤14/fler försök). Allt lokalt.
- Lansering i vanliga: byt `PUB6=IS_BETA` mot `true`.
- Testat i headless Chrome mot låtsas-Supabase: ordningen på startsidan, Memory till slutet, vanliga bygget oförändrat (inget Rita-kort, "ANNONSER · EXEMPEL"). Inte provat på riktig telefon.
- Inte gjort än (Henriks önskemål 2026-12-19): roliga videos för barn (egna eller länkade? öppen fråga), riktig testreklam, egen domän + sökbarhet (titel/beskrivning/delningsbild),
  säkrare inloggning än bara namn och granskning av teckningar innan främlingar släpps in. OBS: barnläget har länkar ut (YouVersion, BibleProject-film via "Mer om boken").

## 2026-12-22 – 🎯 Kärnbetan (flaggan `CORE7` = `IS_BETA`, BARA BETAN, ingen SQL)
Henrik frågade om feature creep och ville ha en beta som är en bra kärnversion. Hans val: kärnan = Dagens vers, Rita & gissa, grupper/topplista och Duell mot en vän; resten döljs helt.
- Startsidan i betan (`home7()`, anropas efter `home6` i `home5`): Dagens vers (lätt läge för nya) → stort Rita & gissa-kort → raden ⚔️ Duell mot en vän (`#duel7` → `g5Duel("steg")`) → inbjudningar/mina dueller → Installera appen → annonser.
  Dolt: `#duo4` (Duell/Lekar-rutorna), `#mara5`, `#kidsRow4` (barn), `#tvJoin4`, `#chal5`.
- Duell = bara 🔖 Blint bokmärke: `openDuelMenu` tvingar `DUEL_KIND="steg"` + `DM_ONE=1` (inga andra typer, ingen Femkampen-knapp, även från Mina dueller → Ny duell).
- Lekar-sidan (`g5List`) ger bara `rita` och `steg` om man hamnar där. Röstsamtal var av först men är på igen sedan GROW8 (se nedan).
- Inget är borttaget ur koden. Gamla länkar (`?lek=`, `?duell=` med andra typer, `?krig`, `?tv`) fungerar fortfarande. Tillbaka till allt: `CORE7=false`.
- Jag (⚙️) i kärnbetan, rensad 2026-12-22 em (Henrik: "kugghjulet visar för mycket, ingen bryr sig om statistik"): bara figur + namn, Mina grupper (＋ Ny grupp / Gå med), Topplista, Ändra profil, Notiser, Bjud in fler. Borta i betan: Statistik, streak/totalpoäng-raden, ort/församling-raden, 💛 Känner du dig nere?, versionsraden.
- Länken "Hoppa över – vanliga läget" under nybörjarkortet (`#ezAlt5`) är dold i kärnbetan – nya utan grupp börjar alltid i lätt läge.
- Testat i headless Chrome mot låtsas-Supabase: betans startsida, duellrutan, Rita & gissa öppnas, inga JS-fel; vanliga bygget oförändrat (alla 12 lekar, Duell/Lekar/barn/TV-kod kvar). Inte provat på riktig telefon eller mot riktig databas.

## 2026-12-22 – 🎨 Skisser: "Går inte att gissa" + rita om egna teckningar (direkt i båda, `skiss3.sql`)
- Efter en skiss (rätt eller missad): knappen "🤷 Går inte att gissa – be om en ny teckning" (`#skVote` i `skEnd` → `sketch_vote`). En röst per person, bara den som gissat,
  inte på egna. **2 röster** (gräns vald av Claude, står i `sketch_vote`) → status `redo`: teckningen visas inte för fler (inte heller i Femkampen) förrän tecknaren ritat om den.
- Skisshemmet (`skHome`): "Dina teckningar" har "✏️ Rita om" på alla egna (status ok/redo, upp till 100 st), de som röstats bort ligger först i orange + stort kort överst
  "🤷 Din teckning av BRÖD går inte att gissa". Rita om = `skDraw(i,{id,word})` (samma ord, 60 s) → `sketch_redo`: byter teckningen först när man sparar, tar bort gamla
  gissningar och röster så att alla får gissa på den nya (hamnar sist i kön). Ingen notis till tecknaren – syns först när hen öppnar Rita & gissa.
- `skiss3.sql`: tabell `sketch_votes`, RPC `sketch_vote`, `sketch_redo`; `sketch_mine` (+ `votes`, `prompt`, 100 rader), `sketch_json` (+ `votes`, `voted`).
  Utan SQL:en: inga Rita om-knappar (`v3` = `votes` finns i svaret) och röstknappen säger "Röstningen är inte igång än".
- Testat: SQL:en i lokal Postgres 16 (röst kräver gissning, inte egen, 2 röster → redo, bara tecknaren kan rita om, gissningar/röster nollställs) och flödet i headless Chrome
  mot låtsas-Supabase. **Inte provat: riktig telefon.** SQL:en körd av Henrik 2026-12-22 (tre förifyllda länkar, han svarade "Klart" – inte kontrollerat i databasen av Claude).

## 2026-12-22 – 🖍️ Måla efter siffror i barnläget (flaggan `MALA8` = `IS_BETA`, BARA BETAN, ingen SQL)
Henriks idé: en barnversion av Rita & gissa. Två varianter bollades – (1) Rita & gissa för barn med lätta ord och tre knappar att gissa på (EJ BYGGD, nästa steg) och (2) måla efter siffror för de minsta. Henrik valde att börja med (2).
- Versjakten för barn → 🖍️ Måla (3–6 år, `data-mlnew`) → lista med 6 bilder (`mlList`, vyn `mala`) → målarvyn (`mal`, `mlHTML`): välj en färg i paletten (runda knappar med siffror), tryck på fälten med samma siffra.
  Fel fält: fältet blinkar, texten säger "Det fältet ska ha färg 3" och rätt färgknapp hoppar. Ingen färg vald: "Välj en färg 👇" hoppar. Färg där alla fält är klara får ✓.
  Klart: "🎉 Vad fint du målade! ⭐" + kort rad om berättelsen + 📖 referens + Läs i Bibeln, knappar Måla en bild till / Måla om den här. ⭐ första gången en bild blir klar. Ingen läsning krävs för att måla.
- Bilderna i `ML_PICS` (SVG 320×320, ritade för hand i koden): Noas ark (1 Mos 9:13), Korset (Luk 24:6), Jona och fisken (Jona 2), Jesus föds (Luk 2:11), Daniel och lejonet (Dan 6), Fem bröd och två fiskar (Joh 6:9).
  Format: `{id,e,n,ref,t,pal:[[färg,namn]…],r:[[siffra,"svg-former",[[x,y,ev. textstorlek]…]]…],d:"detaljer"}` – fälten ritas i ordning (sist överst), siffra = plats i `pal` + 1, varje fält måste ha minst en siffer-etikett.
  Ny bild: lägg till sist i `ML_PICS`. Sparas lokalt i `vjb_kids_mala` = `{id:{f:[fältindex],done:1}}` – halvfärdiga bilder ligger kvar, listan visar ⭐ på klara.
- Ljud: `fPlay("plink")` per fält, `chime` när bilden är klar (samma 🔇-inställning som flanelltavlan, `vjb_kids_mute`).
- **Barnläget är dolt på betans startsida (`CORE7`)** – därför knappen "🧸 Barnläget" i betans testrad överst (`data-b5='kids'`; testraden syns bara för admin/testare sedan kärnbetan). Memory nås bara den vägen i betan.
- Lansering i vanliga: byt `MALA8=IS_BETA` mot `true` (testradsknappen följer med `MALA8` men raden finns bara i betan).
- **Utökat samma dag (em):** 18 bilder – 12 för barn (nya: Den gode herden, Duvan, Ängeln, Gud är kärlek, Gud skapade allt, Jesus stillar stormen) och 6 🧩 mosaiker för vuxna (`lvl:2`: Korset Joh 3:16, Stjärnan över Betlehem Matt 2:10, Den brinnande busken 2 Mos 3:2, Kungarnas Kung Upp 19:16, Vinstocken Joh 15:5, Ett ljus på min stig Ps 119:105).
  Mosaikerna skrivs som rutmönster i `ML_MOS` (16 rader × 16 tecken, tecknen = plats i `k`, 6–8 färger) och görs om till ML_PICS-format av `mlMosaic()`: en bit = sammanhängande rutor i samma färg inom en tegelförskjuten ruta om 4×4 → 44–59 bitar per bild. Ny mosaik: lägg till sist i `ML_MOS`. Mosaiker ger ingen ⭐ (✓ i listan).
  Vald färg: fälten som ska ha den färgen tonas ljust beige (`mlHl`, `.hl`) – gäller alla bilder.
- **På betans startsida:** raden "🖍️ Måla efter siffror NY" under Duell mot en vän (`#mala8` i `home7`, `KIDS.home=1`): listan visar då Mosaik först, sen För barn, rubriken är "Måla efter siffror" och ← går till startsidan. Via barnmenyn: För barn först.
- **iPad/bred skärm** (`#s-kids.wide` när vyn är mala/mal/mem6, från 700 px): skärmen får vara 1000 px bred, bilden blir så stor som höjden tillåter (`.ml-wrap` max = höjden − 250 px, så bild + palett ryms utan scroll i både liggande och stående), 4 bilder per rad i listan, större färgknappar. På mobil gäller också höjdgränsen (små mobiler slipper scrolla).
- 🃏 **Memory** (samma flagga): 40 motiv i `KM6` (förut 12), korten ligger rörigt (`M6.j` = vridning ±9°, förskjutning, storlek per kort, klass `.mess`), 10 par (5×4) på bred skärm, annars 6 par. Stjärnor: ≤ par+4 försök = 3, ≤ par+8 = 2.
  Henrik bad Claude väga alternativen själv: mosaik valdes för vuxenbilderna (går att göra många och svåra utan att rita varje bild för hand, känns som vuxen-målarappar), "rörigt rutnät" i stället för helt fritt utslängda kort (korten får inte överlappa och måste gå att träffa för små fingrar).
- Testat i headless Chrome: mobil 390×800, iPad liggande 1024×768 och stående 820×1180 – alla 18 bilder målade klart, startsidans rad, bakåt, memory 12/20 kort, inga JS-fel; vanliga bygget oförändrat. Inte provat på riktig iPad/telefon.
- Testat i headless Chrome (mobilstorlek, utan databas): menyn, listan, alla 6 bilder målade klart, fel färg/ingen färg, sparat läge, bakåt-knappen, inga JS-fel; vanliga bygget har inget Måla. **Inte provat på riktig telefon eller av ett barn** – fälten kan vara för små för små fingrar (minst: lejonets nos, fiskarna).

## 2026-12-22 em – 🌱 GROW8: dela, skicka teckning, liv, firande, gästläge + röstlobby (flaggan `GROW8` = `IS_BETA`, BARA BETAN, ingen SQL)
Henrik tyckte kärnbetan var tråkig och frågade vad som ger besökare. Blocket "🌱 GROW8" ligger före `__TK__` i mallen.
- 👤 Gästläge: ny besökare i betan får direkt en profil "Gäst NNNN" (`guestMake` → `save_profile`, i uppstarten före `go`) och hamnar på startsidan – ingen namnskärm.
  Efter 3 spelade (räknare `g8Count`: klar vers i `finish`/`groupRoundDone`, lätt läge, gissad skiss) frågar startsidan "Vad heter du?" (`g8Ask`, väntar tills andra rutor stängts).
  Nytt namn → gästprofilen byter namn (samma id/kod). Namn som redan finns → tryck på dig / `nlLogin`. "Inte nu" → frågar igen efter 3 till. ⚙️ har knappen "👋 Skriv ditt namn" för gäster.
  `isGuest()` = namnet matchar `Gäst NNNN`. Gäster visas inte i namnlistorna (`nlMatch`, gäller båda byggena). OBS: gästprofiler skapas i riktiga `profiles`-tabellen.
- 📤 Dela resultatet (`g8ShareTxt`): efter dagens vers (vanliga läget: knapp i `#donebar`; lätt läge: överst i resultatet). Text med datum, en rad färgrutor per gissning
  (bok + 4 siffror, 🟩🟨⬛; lätt läge = ✅❌-stegen), N/5, poäng, 🔥 svit och "Kan du slå mig?" + länk `…/beta/?gissa`.
- 🎨 Skicka en teckning: "📨 Skicka till en vän" efter sparad teckning och "📨 Skicka" på varje egen godkänd teckning (`sk8Send`) → länk `?skiss=ID`.
  Mottagaren (även gäst) kommer rakt in i uppspelningen (`sk8Open` → `sketch_get`, kräver femkamp.sql). Egen/redan gissad/borttagen → toast.
- 🟢 Liv på startsidan (`#life8` under verskortet): "N har spelat dagens vers · Valter klarade den på 2 försök" ur `SCORES` (dagens runda 1). Avslöjar inget svar.
- 🎉 Firande (`g8Cheer`/`g8Confetti`): konfetti + vibration vid rätt vers, toast "🔥 N dagar i rad! Ny vers i morgon." Svit i betan räknas lokalt (`g8Streak`, `vjbB_g8_days`)
  eftersom betan inte sparar poäng; hälsningsraden på startsidan använder den.
- 📞 Röstsamtal är PÅ igen i kärnbetan. Startsidan: raden "Prata & spela med vänner" (`#vc8` → `vcLobbyOpen`). I samtalsrutan finns bara Rita & gissa, Med andra ord och 🎚️ 0 till 1000 (`CORE7`-filter på `VC_LOBBY`; Sist kvar borttaget där 2026-12-23, Henriks val).
  0 till 1000 är en duell utan tid, inte ett live-rum: `vcStart("tusen")` → `createDuel(null,"tusen")` utan dela-ruta, annonseras en gång i samtalet (`VC.annOnce` → `p_game` `{k:"d:KOD",dg:1}`);
  de andra får raden "X startade 🎚️ 0 till 1000" → `vcGoGame` → `acceptDuel` (första blir motståndare, övriga får kopia – samma frågor). Var och en spelar i egen takt, resultatet som vanliga dueller. Testat med två låtsasmobiler.
- Testraden (Vanliga versionen / Testa som ny …) visas i betan bara för admin/testare.
- Testat i headless Chrome mot låtsas-Supabase: ny besökare → gäst → startsida, rätt vers → konfetti/toast/dela-knapp/delatext, namnfrågan efter 3 → namnbyte, `?skiss=7` som ny besökare → uppspelning,
  röstlobbyn med låtsasmikrofon (3 spel), vanliga bygget oförändrat (namnskärm för utloggad, inga gäster). **Inte provat: riktig databas, riktig telefon, delning via mobilens dela-ruta.**

## 2026-12-22 – 🧸 Egen barnsida + stora bilder i barnmenyn (flaggorna `KIDSPAGE` / `KID9`, BARA betan + barnsidan, ingen SQL)
Henrik: "Vi kanske ska göra en separat sida för Versjakten barn? Gör större bilder för varje alternativ."
- **Egen sida:** https://kinghenrik98.github.io/Versjakten/barn/ – `build_beta.py` bygger `barn_index.html` (samma bygge som betan men `KIDSPAGE` = true, platsen `__KIDS__` i mallen)
  → kopieras till `../barn/index.html`; `pwa/manifest_barn.json` → `../barn/manifest.json` (namn "Versjakten för barn", ikonerna i roten, går att lägga på hemskärmen som egen app; ingen service worker).
  Ingen inloggning och ingen databas: `ME` = null, `go()` går alltid till `kids`, start-blocket hoppar över allt annat. Ingen ←-knapp på menyn; längst ner liten länk "Till Versjakten för vuxna ›" (`../`).
  Stjärnor/sparat ligger i samma `vjb_kids_*` som barnläget i appen (samma webbplats → delas på samma telefon).
  Betans testrad: "🧸 Barn" öppnar nu barnsidan (`../barn/`). Barnläget inne i vanliga appen är oförändrat.
- **Stora bilder (`KID9` = `IS_BETA||KIDSPAGE`):** barnmenyn (`k9Menu`) är en kolumn med ett stort bildkort per val (`k9Card`, `.kd-menu.k9`): 🎬 Berättelser (= Flanelltavlan, nytt namn i menyn),
  🖍️ Måla, 🃏 Memory, 🧠 Lär dig versen, ✏️ Vilket ord fattas?, 📚 Var står det?. Bilderna: filtbilder ur `KSCN` (`k9Scn(nr)`, fylls av `k9Mount`), halvmålad ark (`k9Mala`), egna SVG:er (`k9Mem`, `k9Fill`).
  Berättelselistan (`k9Flan`) har samma stora kort, bild per berättelse via `K9_FL` (Jesus föds visar de vise männen – ingen stallbild finns i `KSCN`).
  Måla-listan är som förut (2 kolumner med bilderna).
- Lansering: barnsidan ligger redan ute (egen adress, ingen länk dit från vanliga). Stora menyn i vanliga appens barnläge: byt `KID9` mot `true` (kräver också `MALA8`/`PUB6` för Måla/Memory).
  **Varje gång betan byggs ska också `barn_index.html` kopieras till `../barn/index.html`**, annars blir barnsidan gammal.
- Testat i headless Chrome (mobilstorlek, utan databas): barnsidan öppnar menyn direkt, alla sex val öppnas och ← går tillbaka, berättelselistan → berättelse → tillbaka, inga JS-fel;
  betans barnläge har nya menyn, vanliga bygget har gamla menyn (4 val). **Inte provat på riktig telefon** – sex filtbilder med filter i en lista kan scrolla trögt på äldre mobiler.

## 2026-12-30 – 🚀 Betans startsida LANSERAD i vanliga + reklamen bort + länk till barnsidan + Rita & gissa: mer slump och person-motiv (i båda, ingen SQL)
Henrik (efter att ha sett en bild av betans hemskärm): "Bra, lansera detta."
- **Lanserat i båda:** `PUB6`, `CORE7`, `GROW8`, `MALA8`, `KID9` = `true` (var `IS_BETA`). Vanliga har alltså nu kärnstartsidan: Dagens vers → stort Rita & gissa-kort → Duell mot en vän →
  Prata & spela med vänner → Måla efter siffror → Versjakten för barn → Installera appen. Gästläge, dela resultat, skicka teckning, firande m.m. (GROW8) gäller också vanliga.
  Dolt i vanliga precis som i betan: Lekar-rutan, Maraton, Sist kvar, Tidernas krig m.m. (koden finns kvar, gamla länkar `?lek=`, `?krig`, `?tv` fungerar). Tillbaka till allt: `CORE7=false`.
  Bara betan har kvar: inga sparade poäng, egen lokal versstatus (`SKP`/`BK`), testraden, 👥-knappen.
- **Reklamen bort** (`NOADS` = true): `renderHomeAds` döljer `#homeAds`, `adHtml()` och `maoAd()` ger tom sträng. Tillbaka: `NOADS=false`.
- **Länk till barnsidan:** raden 🧸 Versjakten för barn på startsidan (`#barn10` i `home7`, en vanlig länk till `siteBase()+"barn/"` = https://kinghenrik98.github.io/Versjakten/barn/).
- **Rita & gissa live – förslagen (`rsPick`):** mer slump – alla berättelser väger lika (de 36 äldsta bara lite efter), större slumpdel, sedda förslag tyngre (+6) och listan minns 110 (förut 50).
  Nytt `rsSeen`: det som ritas i ett rum läggs i `vjb_rita_seen` hos ALLA i rummet (i `drawRender` när `s.prompt` syns), inte bara hos tecknaren – så nästa spel/nästa person får inte samma.
- **Skriv-läget:** `drawCands` provar upp till 12 berättelser per gissning (förut 4 – "Mose"/"kungen" passar på många). Personer som nämns i en berättelse godkänns som svar
  (de flesta fanns redan; Jesus/Gud godkänns inte på berättelser eftersom de passar för många). 19 nya enkla **person-motiv** sist i `RSTORY`/`RSTORY_BOOK`/`RS_LVL` (index 144–162, alla lätta):
  Salomo, Adam (och Eva), Petrus, David, Abraham, Drottningen av Saba, Paulus, Farao, Mirjam, Patmos (Johannes), Noa, Mose, Jesus, Maria, Ängel, Elia, Josua, Herodes, Saul.
  Gamla appversioner känner inte till index 144+ (får starta om via uppdateringsraden).
- Testat i headless Chrome mot låtsas-Supabase: vanliga bygget med profil och som ny besökare (gäst → startsidan), ordningen på startsidan, ingen reklam, barnlänken, 300 dragningar ger 127 olika förslag,
  tre dragningar i rad utan upprepning, "Salomo"/"kungen"/"mose" ger träffar. **Inte provat: riktig databas, riktig telefon, två mobiler i samma rum.**

## 2026-12-30 em – 🖍️ Måla: mosaiken bort, tre svårare bilder med zoom + 🎨 Rita live: brickor eller skriva, hjälp och mer felstavning (ingen SQL)
**Publicerat i VANLIGA 2026-12-30 ca 17:00 (Henrik: "Kör vanliga versionen"). `beta/index.html` och `barn/index.html` är INTE uppdaterade än** – `src/beta_index.html` och `src/barn_index.html` är byggda och kan kopieras ut när Henrik säger till.
- **Måla:** mosaikerna visas inte längre (`ML_MOSON=false`, `ML_MOS`/`mlMosaic` finns kvar i koden). Nya rubriken "🔍 Svårare – många små fält, zooma in" med tre bilder (`ML_BIG`, `lvl:3`):
  ⛪ Kyrkfönstret (Joh 8:12, 80 fält, 8 färger), 🌟 Betlehem om natten (Mika 5:2, 83 fält, 13 färger), 🌍 Skapelsen (1 Mos 1:31, 103 fält, 13 färger).
  Görs av `src/mala_gen.js` (formerna, `node mala_gen.js > scenes.json`) + `src/mala_label.py` (headless Chrome räknar ut var siffran får plats i varje synligt fält och hur stor den får vara → `big.json`,
  som klistras in som `ML_BIG`). Ny bild: skriv en funktion i mala_gen.js. Minsta fält har ca 3 enheters radie (av 320).
  Zoom (`mlZoom`, bara lvl 3): bilden ligger i en ruta som går att dra i (`.ml-wrap.zoom`, vanlig scroll), ＋/− (×1,6, max 6×) eller två fingrar (`ML_PIN`). Zoomar ut när bilden är klar. Tunnare linjer (`P.sw`) och siffror (`.ml-svg.fine`).
  Rättat samtidigt: siffrornas storlek per fält (`l[2]`/`P.fs`) slog aldrig igenom (CSS vann över attributet) – sätts nu som style.
- **Rita & gissa live – gissa med brickor eller skriva:** var och en väljer själv med två knappar över gissningen (`drGm`/`drGmBar`, sparas i `vjb_rita_gm`, standard 🔤 Brickor).
  Brickor = stava huvudordet (`draw_letters` ger brickor + längd även för berättelserna, fel = 3 s paus). Skriva = som förut, flera svar godkänns.
  Tecknaren ser raden "De andra stavar SVÄRD med brickor – eller skriver svärd, salomo, …". Hjälp i skriv-läget (`drHelp`): efter 30 s "Ordet har N bokstäver", efter 50 s tips om brickorna.
  **Första bokstaven som hjälp är inte byggd** – klienten vet inte ordet, det kräver en liten SQL-funktion.
- **Mycket mer felstavning** (`wClose`): 1 fel från 4 bokstäver, 2 från 5, 3 från 8 (förut 1 från 5, 2 från 9); 3 bokstäver: 1 fel om första bokstaven stämmer. Stammar (`wCloseS`): 1 fel från 4, 2 från 7.
  Upp till 16 berättelser provas per gissning.
- Testat i headless Chrome: listan (12 barnbilder + 3 svårare, inga mosaiker), zoom med knapparna, alla tre bilderna målade klart, "sallamo" → SALOMO, "bartemeus" → BARTIMAIOS, inga JS-fel.
  **Inte provat: riktig telefon (nypzoom, små fält under fingret), live-rum med brickor mot riktig databas.**

## Funktioner
- Profiler (namn, figur, ort, församling) med personlig kod som fungerar som lösenord.
- Startsida: streak 🔥, veckoremsa, gruppkort, stort maratonkort, duellkort, notisrad, app-rad, "Mer att göra" (svep), tips.
- Meny: Spela, Topplista, Utbildning, Grupper, Jag.
- Topplistor: Hela Sverige, Min församling, Min ort, Församlingsligan, grupper; Idag/Veckan/Totalt/Maraton.
- Maraton (Valters idé): slumpade verser i rad tills miss; rekord + topplista. Pågående lopp syns i topplistan ("🏃 på 49") via `marathon_live`.
- Märken, bibelresa (66 böcker), statistik.
- Församlingsregister: välj i lista, föreslå ny → admin godkänner.
- Grupper: inbjudningslänk `?grupp=KOD`. Gruppsida med:
  - 5 verser/dag = dagens vers + 4 extra för gruppen, en gemensam topplista
  - Chatt (bara medlemmar), reaktioner, böneämnen, spoilerskydd. Automatiska resultatinlägg sparas men visas inte; tydlig dagsrubrik.
  - 👑 dagens krona (bäst idag, annars gårdagens vinnare), 🔥 gruppens eld
- Bjud in fler (dela-knapp), versionsbyte Vanlig/Beta/Admin för admin och testare.
- Utbildning (Paulus-ramsa, "sätt i ordning", 66 böcker med BibleProject-film, tips), "Utmana med ditt resultat" och
  exempelreklam (växlar: Polkapengen, Valters rabalder "Gocart nära dig", Klasströjor) finns i båda. Bara i betan: 👥-knappen.

## Databas (Supabase)
Tabeller: `profiles` (koder dolda via kolumnrättigheter; `is_admin`, `is_tester`), `groups`, `group_members`,
`beta_scores` (dagens verser), `marathon_runs`, `marathon_live`, `churches`, `group_scores` (gruppens extra verser, runda 4–5),
`group_messages`, `message_reactions`, `duels`, `push_subs`, `draw_rooms`, `draw_players`, `draw_strokes`, `draw_guesses`,
`sketches`, `sketch_plays`, `lek_rooms`, `lek_players`, `lek_moves` (de elva sista utan direkt läsrätt – allt via RPC). Gamla tabellen `scores` hör till första versionen.
All skrivning sker via RPC-funktioner (security definer) som kontrollerar personlig kod:
`save_profile`, `login_profile`, `submit_score`, `submit_marathon`, `marathon_progress`, `create_group`, `join_group`, `leave_group`,
`my_groups`, `submit_group_score`, `get_messages`, `send_message`, `react_message`, `delete_message`,
`my_group_activity`, `create_duel` (p_kind), `get_duel`, `join_duel`, `cancel_duel`, `duel_move`, `duel_submit`, `duel_invite`,
`my_duel_invites`, `my_duels`, `save_push` (p_time), `delete_push`, `set_push_time`, `my_push`,
`draw_create`, `draw_join`, `draw_start`, `draw_pick`, `draw_stroke`, `draw_guess`, `draw_finish`, `draw_state`,
`sketch_save`, `sketch_today`, `sketch_submit`, `sketch_report`, `sketch_mine`, `sketch_review_list`, `sketch_review`, `sketch_get`,
`duel_progress`, `duel_board`, `fem_sketch`, `admin_*`.
Interna: `duel_me`, `duel_clone`, `notify_push`, `push_now_sthlm`, `draw_next`, `draw_tick`, `sketch_json`, `vj_admin_id`, trigger `duels_notify`.
Extensions: pg_net, pg_cron. Kolla notisanrop: `select * from net._http_response order by id desc`.
SQL-filer i körordning: `beta_schema.sql`, `beta_maraton.sql`, `beta_kyrkor.sql`, `admin.sql`, `beta_grupp.sql`, `maraton_live.sql`, `en_dagsvers.sql`, `poang_80.sql`, `poang_dagsvers.sql`, `duell.sql`, `push.sql` (hemligheten är bortplockad i repot), `push_tid.sql`, `duell2.sql`, `duell3.sql`, `rita.sql`, `rita2.sql`, `skiss.sql`, `rita4.sql` (innehåller `rita3.sql`), `rita5.sql` (används inte), `rita6.sql`, `rita7.sql`, `lek.sql`, `lek2.sql`, `avatar.sql`, `rita8.sql`, `duell4.sql`, `duell5.sql` (körd 2026-12-09), `duell6.sql` (körd 2026-12-09), `duell7.sql` (Live bäst av N, körd 2026-12-09), `skiss2.sql` (körd 2026-12-09), `oppna.sql` (körd 2026-12-09), `rita10.sql` (draw_skip), `femkamp.sql` (EJ KÖRD än 2026-12-09 – Femkampen + Vem är jag? v4; innehåller duell5:s `duel_submit`), `namn_login.sql` (login_name – logga in med namn, körd 2026-12-10), `tusen.sql` (my_duel_invites + verse, körd 2026-12-10), `lek3.sql` (leken 'fem' = Femkampen live, körd 2026-12-10), `rita11.sql` (svårighet + draw_offer, 2026-12-14), `torn.sql` (🧱 Babels torn: tabellen tower_scores + tower_submit/tower_top, 2027-01-01 – skickad till Henrik som förifyllda länkar, EJ bekräftat körd när detta skrevs)
(+ två små: grant select (is_admin) och is_tester-kolumnen för Valter och Johan).

## Personer
- Henrik (admin, Android), Valter och Johan Öhrvall (testare, `is_tester`). Oskar Krantz spelar dueller.

## 2026-12-10 – logga in med namn, enklare startsida, Jag med grupper, installera-sidan, betan borttagen (direkt i vanliga, `namn_login.sql`)
- 👋 Logga in med namn (`NAMELOGIN`): utloggad → `s-onboard` får klassen `nl` och visar bara `#obNL` ("Vad heter du?"). Gamla formuläret används bara för Ändra profil.
  `nlMatch` letar i PROFILES (exakt namn + samma förnamn/början av namnet), `nlPick`: exakt träff → in; "Ulf J" med en enda träff som börjar så → in;
  bara förnamn när det finns fler/andra med samma förnamn → "Skriv efternamnet också – eller tryck på dig"; ingen träff → ny profil direkt (`save_profile`, slumpad figur, ingen kod visas).
  Tryck på en person i listan → `login_name(p_id)` (namn_login.sql) som ger profilen inkl. kod. **Admin-profiler kräver kod** (🔑 i listan, öppnar kod-rutan).
  OBS: vem som helst kan logga in som vem som helst (utom admin) – medvetet val, få spelare som Henrik känner. "Logga in med kod" finns kvar som liten länk.
  `afterLogin(msg)` = gemensamt efter inloggning (lek/rita/duell/spela-länkar). Inbjudnings-rutan `invGate` visas inte längre (namnet räcker). Utloggning frågar inte om kod (utom admin).
- 🏠 Startsidan (`HOME4`, `home4()` sist i `renderHome`, flyttar om elementen): "Hej Ulf! 🔥 5 dagar i rad" → verskort (`#playCard`: grupp/dagens vers, versens text, 5 staplar för gruppen,
  knapp "Spela vers 3 av 5 →" / "Se dagens resultat →") → duellinbjudan + pågående spel → ⚔️ Duell / 🎲 Lekar som två rutor (`#duo4`, klickar på gamla `duelRow`/`lekRow`)
  → 🧸 Versjakten för barn (`#kidsRow4`) → 📲 Installera appen (streckad, dold i appen) → ("Mer ▾" borttaget 2026-12-10, se nedan).
  Streak-raden, veckoremsan och testraden är dolda.
- 👤 Jag (`renderStats`): figur, namn, ort/församling, 🔥 + totalpoäng, MINA GRUPPER (tryck → gruppsidan, ← tillbaka till Jag via `GRP_BACK`), ＋ Ny grupp / 🔗 Gå med,
  📊 Statistik (ny skärm `s-mystats`, `renderMyStats` = gamla statistiken), 🎨 Ändra profil och figur, Bjud in fler. Admin ser Admin-länken överst.
- Menyn: bara Hem, Topplista, Jag (Grupper och Utbildning borta; `go("groups")` → Jag; röd prick för nytt i gruppchatt sitter på Jag).
  **Ändrat 2026-12-10:** menyn = Hem, 🎲 Lekar (`#navLek` → `lekMenu()`/`lekRender()`, ingen egen skärm), Jag. Topplistan nås från Jag (`#jBoard`, ← tillbaka till Jag)
  och övriga ställen som förut; `board` är inte längre i `NAV_SCREENS` (så ←-knappen syns). Startsidans `#duo4` har tre rutor: ⚔️ Duell, 🎲 Lekar, 🎨 Rita & gissa (`#duo4r` → `skHome()`).
- 📲 Installera appen (`s-install`, `openInstall(os)`/`renderInstall`): Android/iPhone (förvald efter telefonen), steg (samma texter som hemskärmsnotisen) + "📋 Kopiera länken",
  "📲 Installera nu" om Chrome erbjuder det, sist röd ruta "Viktigt när appen funkar: logga ut här" + knapp → loggar ut i webbläsaren och visar "Öppna Versjakten från hemskärmen och skriv ditt namn".
  OBS Android: appen delar lagring med Chrome, så utloggningen loggar ut appen också – då skriver man bara namnet igen. Hemskärmsnotisen (`APPINTRO`) visas först efter 3 besök (`vjb_visits`) och knapparna går till installationssidan.
- Startsidan, efterjustering samma dag: ⚔️ INBJUDNINGAR TILL DUELL (`#invBox4`, `renderInvBox`, alla i `DUEL_INV`, max 5, visas bara när det finns några) direkt under verskortet;
  gamla `#duelInv`-raden dold. Pågående spel har ✕ (`.ogx`) som döljer raden på startsidan (`vjb_og_hide`, nyckel challenger|kind|verse). Annonserna (`#homeAds`)
  ligger synligt längst ner (inte i Mer). Mer luft under menyn: `.screen` padding-bottom 76 px + safe-area, startsidan +60 px.
- Betan borttagen: inget `beta_index.html`, `IS_BETA` = false (👥-knappen syns inte längre), versionsbytet visar bara Admin.

## 2026-12-10 – 🎚️ 0 till 1000 (ny duelltyp, direkt i vanliga, ingen SQL)
- Duellmenyn har ny typ `tusen` "0 till 1000" (märkt NY): sifferfrågor där alla svar ligger 0–1000. `DG_TU` = 111 frågor [fråga, svar, ref, rad] –
  FYLL BARA PÅ SIST. Antal 5/10/15 (standard 10), 25 s per fråga (`TU_SEC`).
- Spelas med guldlinjal (`tuRuler`, `tuRound`): dra/tryck på linjalen, −10 −1 +1 +10 (håll inne = upprepa, snabbare efter en stund), ⌨️ knappsats. Utan gissning
  syns "?" och "Lås svaret" är grå. Tiden slut: har man flyttat linjalen låses det värdet, annars 0 p. Svaret (`tuReveal`): guldflaggan glider till rätt svar,
  siffran räknas upp, stapel mellan gissning och svar (grön/gul/röd), "+88 p", ref + kort rad.
- Poäng `tuPts`: exakt = 125, annars round(100 × (1 − avstånd / max(40, 0,6·svaret))), min 0.
- **Ingen SQL:** sparas i databasen som kind `tal` med frö −(q·32 + 16 + n). `tuSeed(v)` känner igen det ((−v)%32 ≥ 16), `dvN` tar %16.
  `rpc()` byter `p_kind:"tusen"` → `"tal"` på väg ut och `tuFix` gör om `tal`+sådant frö → `tusen` i allt som kommer tillbaka (get_duel, my_duels, …).
  Därför: notisen säger "🔢 Närmast vinner – gissa siffran" och inbjudningslistan (my_duel_invites skickar inte verse) visar 🔢 Närmast vinner tills man öppnar.
  `tusen.sql` (my_duel_invites skickar också verse) rättar inbjudningslistan – körd 2026-12-10 (Henrik klistrade in den i mobilappen; ?content=-länken fyllde inte i något där).
  Vill man ha en riktig egen kind: lägg till 'tusen' i `create_duel` och i `notify_function.ts` och ta bort mappningen i `rpc()`.

## 2026-12-10 – "Mer" borta från startsidan (direkt i vanliga, ingen SQL)
- Startsidan har inte längre "Mer ▾" (`#moreBtn4`/`#homeMore4` döljs i `home4()`). Annonserna ligger kvar längst ner.
- 🎲 Lekar-menyn har rubriken "Spela ensam" (`lekSoloHTML`/`lekSoloWire`, `data-solo`): 🏃 Maraton (`openMaraLobby`), 🎯 Öva på kartan, ❓ Snabbquiz,
  🔢 Ordningen, 📖 Veckans bok, 📚 Utbildning, 💛 Känner du dig nere?.
- 🔔 Notiser ligger i Jag (`#jPush` → `openPush`, bara om telefonen klarar push). Församling ändras via "Ändra profil". Kärnbibeln-tipset och
  Sist kvar-kortet (finns i Lekar) visas inte längre på startsidan.

## 2026-12-10 – ⚔️ Pågående dueller + Mina dueller (direkt i vanliga, ingen SQL)
- Ersätter "🎮 Pågående spel" (som bara visade Femkampen). Gäller alla dueller utan tid (inte live). `duelGroups()` slår ihop kopior av samma
  utmaning (challenger|kind|verse) till en rad: `st` = turn (jag har inte spelat) / wait / done (alla kopior status done), `old` = klar och > 7 dagar,
  `ppl` = motståndare + om de spelat (ur `my_duels`), `nw` = nytt resultat.
- Startsidan `#openGames`: rubrik "⚔️ Pågående dueller" + "Alla (N) ›", max 3 rader (Din tur först, sen väntar, klara bara < 2 dygn), ✕ döljer (`vjb_og_hide`).
- Rutan Mina dueller (`openMyDuels`, modal `#dlsModal` skapas i JS): Din tur / Väntar på andra / Klara / 🗄️ Arkiv (ihopfällt, klara > 7 dagar) + ⚔️ Ny duell.
  I duellmenyn ersätter knappen "📋 Mina dueller · 1 din tur · 2 väntar ›" gamla listan "Dina dueller utan tid".
- Kort (`ogCard`): topplista ur `duel_board` (`openBoard`, var 30:e s). Innan man själv spelat ger duel_board [] för andra typer än vem/fem → bara
  "✓ klar"/"inte spelat än", inga poäng. Poängtext `dScore`: ord → "N ord", fri → "N gissn.", steg → ingen siffra, övriga "N p".
- Egna utmaningar utan motståndare (länken aldrig skickad/öppnad, `lone` i `duelGroups`): bara den senaste visas (startsidan, Mina dueller och "Alla (N)"). Dueller med motståndare visas alltid för båda.
- `my_duels` ger bara 14 dagar (30 rader) → arkivet visar 7–14 dagar gamla. Längre arkiv kräver SQL.
- Publicerat från Henriks Chrome (Claude i Chrome, GitHubs upload-sida) – direkt git-push från molnet nekas.

## 2026-12-23 – 🎨 Nytt skisshem: Gissa själv / Gissa med andra (direkt i båda, ingen flagga, ingen SQL)
Henrik valde förslag B av tre skisser. Ersätter beskrivningen av skisshemmet ovan.
- `skHome`: två rutor bredvid varandra (`.sk2`/`.sk2c`) – **Gissa själv** (= dagens skisser, knapp "Gissa" → `skPlay(0)`, visar "0/3 klara idag"; när alla är klara eller inga finns
  heter knappen "✏️ Rita en själv" → `skPick`) och **Gissa med andra** (= live, röd LIVE-etikett, "Starta" → `drawNew`). Varje ruta har en liten ruta som ritar upp sig i en slinga
  (`skDemo`/`skDemoRun`: påhittade streck, lampa och ark – inga riktiga teckningar, så inget avslöjas).
- Under: knappen "🖼️ Dina skisser N st ›" → egen sida (`SK.mine`): "✏️ Rita en ny teckning" + listan med Rita om / Skicka som förut. ✕ går tillbaka till skisshemmet.
  "Rita en teckning" finns inte längre som eget kort på skisshemmet. Kortet "🤷 Din teckning … går inte att gissa" och 🛡 Granska (admin) ligger kvar på skisshemmet.
- Efter en gissad skiss (`skEnd`): ny knapp "✏️ Lägg in en skiss själv" (`#skOwn` → `skPick`) under Nästa skiss.
- Vanliga `index.html` byggdes om från mallen för första gången sedan 2026-12-22 (skiss3) – allt som bara är i betan ligger bakom sina flaggor.
- Testat i headless Chrome mot låtsas-Supabase (vanliga bygget): skisshemmet med 0/3, allt klart och inga skisser, Dina skisser → tillbaka, gissa → "Lägg in en skiss själv" → ordvalet, inga JS-fel.
  **Inte provat: riktig telefon, riktig databas.**

## 2026-12-30 kväll – 🎨 Rita live: värden väljer Brickor / Skriva / Bok i lobbyn (bara VANLIGA, `rita12.sql`)
Henrik ville ha tre knappar i lobbyn i stället för att var och en väljer brickor/skriva själv.
- Lobbyn (`drawRender`, lobby-delen): "Så gissar alla:" + tre knappar ur `DR_GM` – 🔤 Brickor / ⌨️ Skriva / 📖 Bok, med en förklarande rad under. Övriga ser "Så gissar alla: …".
- `rita12.sql`: kolumnen `draw_rooms.gm` (tiles | type, standard tiles). `draw_set_mode` tar nu `bok` | `tiles` | `type` (och gamla `ord`): `mode` är kvar som bok | ord
  (gamla appar förstår bara det), `gm` säger hur man gissar i ord-läget. `draw_state` (= rita9-versionen) skickar `gm`.
- Klienten: `drRoomGm()` = rummets `gm`; finns den gäller värdens val för alla (`drGm`), väljaren över gissningen (`drGmBar`) visas inte och tipset "Tryck på 🔤 Brickor" efter 50 s är borta.
  Tecknarens rad säger bara det som gäller ("De andra stavar SVÄRD med brickor" / "De andra skriver svärd, salomo …").
- Utan `rita12.sql` (inget `gm` i `draw_state`): precis som tidigare i dag – två knappar i lobbyn och var och en väljer själv. Sidan kan alltså ligga ute före SQL:en.
- Testat: SQL:en i lokal Postgres 16 med låtsastabeller (bok/tiles/type/ord, ogiltigt läge nekas, går att köra två gånger) och i headless Chrome mot låtsas-Supabase
  (tre knappar, byte, gissare får brickor resp. skrivruta utan egen väljare, utan `gm` som förut, inga JS-fel). **Inte provat: riktig databas, riktig telefon, två mobiler.**
- **`beta/index.html` och `barn/index.html` är fortfarande inte uppdaterade** (samma läge som tidigare i dag).

## 2026-12-31 – 🎲 Alla lekar tillbaka på startsidan (bara VANLIGA, ingen SQL)
Henrik: folk frågar efter t.ex. Med andra ord. Ersätter "Lekar-sidan ger bara rita + duelltyperna" i Kärnbetan/2026-12-30 ovan.
- Startsidan: raden "🎲 Alla lekar" (`#lek11` i `home7`, efter Versjakten för barn) → `go("games")`.
- Startsidan: raden "🗣️ Med andra ord" (`#mao11` i `home7`) direkt under Rita & gissa-kortet → "Hur vill du spela?" (en mobil / alla har egen mobil).
- Lekar-sidan (`g5List`) visar allt igen (CORE7-filtret borttaget): Tidernas krig, 0 till 1000, Sist kvar, Med andra ord, Blint bokmärke, Rita & gissa, Var hände det?, Femkampen, Versduell, Vem är jag?, Maraton, Färre ord.
  Duellmenyn från startsidan visar fortfarande bara `DK_CORE`; Versduell och Färre ord från Lekar-sidan öppnar duellrutan med bara den typen (`DM_ONE`).
- Testat i headless Chrome mot låtsas-Supabase: raden syns, Lekar-sidan har 12 lekar, Med andra ord → "Hur vill du spela?", Versduell/Färre ord → rätt duellruta, startsidans Duell → fyra typer, inga JS-fel. **Inte provat: riktig telefon, riktig databas.**
- `beta/index.html` och `barn/index.html` är fortfarande inte uppdaterade.

## 2026-12-31 – 🖍️ Måla: 🧱 Babels torn, svåraste bilden (i VANLIGA, ingen SQL)
Henrik 2026-12-30 (skärmbild av Skapelsen): "Gillar denna, gör en svårare med något helt annat." Byggd och visad som bild 30 dec, publicerad i vanliga 31 dec ca 18:15 efter "Ja, lansera."
- Ny bild sist i `ML_BIG`: 🧱 Babels torn (1 Mos 11:4, id `babel`, 262 fält, 23 färger, 281 siffror), ritad i `babel()` i `src/mala_gen.js`. Länk `?mala=babel`.
  Motivet valde Claude (skulle vara något helt annat än natur och hav): tornet i sju våningar med valv, tegel och blå/guld-fris, ofärdig topp med två byggare och lyftkran,
  stad med palm, flod med båt, kamel, arbetare som bär tegel, tält, tegelugn med eld och rök, tegelstapel.
- Nytt i `src/mala_gen.js` / `src/mala_label.py`, bara för bilder som sätter `multi:1` (hittills Babel): en siffra i VARJE synlig del av ett fält (himlen delas t.ex. av tornet),
  upp till tre extra siffror i stora fält (> 1500 enheter², minst 80 isär) och dubbel upplösning vid mätningen. `d` = detaljer ovanpå som inte går att måla (rep, mast, ögon –
  `mlSvg` ritade redan `P.d`). De fyra äldre bilderna räknas som förut och ger exakt samma `ML_BIG`-data som innan (kontrollerat).
  Skriptet skriver ut "helt dolda" fält (ligger ett fält helt bakom något annat går bilden aldrig att måla klart – får inte finnas) och "delar utan siffra".
  Små fält ska ritas SIST i sin grupp: mätningen räknar med 3 enheters linje, så grannar som ritas efteråt äter ca 1,5 enheter av kanten. Minsta fält i Babel har r = 3, samma gräns som de äldre.
- Testat i headless Chrome på vanliga bygget (mobil 390×844 och 360×640, iPad liggande): listan (5 svårare), alla fem svårare bilderna + arken målade klart, alla 281 siffror ligger
  i sitt eget fält (`elementFromPoint`), riktiga tryck på små fält inzoomat, fel färg/ingen färg, halvfärdig bild kvar efter omstart, delningsbilden skapas, `?mala=babel` med profil
  och som ny besökare (gäst), inga JS-fel. Betan och barnsidan är byggda och provade på samma sätt.
  **Inte provat på riktig telefon.** 23 färger ger fyra rader färgknappar; på små mobiler (360×640) får man scrolla lite för att nå sista raden.
- Sett men inte ändrat (gäller alla bilder): har man målat klart en bild en gång och målar om den, sparas inte det halvfärdiga – `done` ligger kvar i `vjb_kids_mala` och `mlOpen` börjar från tomt.
- `beta/index.html` och `barn/index.html` är fortfarande INTE uppdaterade (byggda i `src/`).

## 2027-01-01 – 🗣️ Med andra ord: tryck på namnet + 1 s paus · 🖍️ Måla: zooma ut vid färgerna · 🎨 Rita live: brickorna bort, förslag + sak/person/berättelse (i VANLIGA, ingen SQL)
Henriks anteckning "Versjakten 2027" (skärmbild). Han gick iväg och lät Claude gissa; tre frågor hann besvaras (Rita live: "Både 1 o 3" = förslag medan man skriver + visa sak/person/berättelse).
- 🗣️ **Med andra ord – ett tryck på vem som sa ordet** (Claudes tolkning av "flera enkelt trycka på vem som sa ordet"):
  - 📱 En mobil, 🙋 Alla mot alla: "✓ Rätt!" + rutan "Vem sa rätt?" är borta. Namnknapparna ligger direkt under ordkortet (`.maopick`/`.maonm`, 2 kolumner, 3 från sju namn) – ett tryck = rätt.
    Sen **1 s paus** (`MAO_HOLD`, `M.hold` i `maoAct`): grön bekräftelse "✓ Valter sa rätt! +2 p var …" ligger ovanpå ordkortet (`.maoswap`/`.maoyes`, samma storlek så knapparna inte flyttar sig),
    klockan står still och "↩ Ångra" (`maoUndo`) tar tillbaka poängen och ordet. Två lag har kvar "✓ Rätt!" utan paus.
  - ⚡ Alla har egen mobil: den som förklarar har namnknapparna direkt ("Sa någon ordet högt? Tryck på namnet") i stället för "✓ Någon sa rätt" → välj vem. Bekräftelsen visas direkt i `#maoW` och nästa ord
    kommer tidigast efter pausen (`LEK.hold`); värden förlänger turen med 1 s när draget har `by` (`maoHost`). Skrivna gissningar rättas som förut, utan paus.
- 🖍️ **Måla – zooma ut-knapp vid färgerna** (`#mlZa`, `mlZoomOut`): rund 🔍−-knapp först bland färgknapparna i bilderna som går att zooma (lvl 3). Ett tryck zoomar mjukt ut till hela bilden (0,28 s);
  nedtonad när man redan ser allt. Första gångerna man zoomar in (3 ggr, `vjb_mala_zh`) blinkar knappen + toast. Babels torn-bilden fanns redan (2026-12-31) – anteckningens "Rita Babels torn" tolkades som den.
- 🎨 **Rita & gissa live – brickorna borta, skriva med förslag** (ersätter 2026-12-30 "Brickor / Skriva / Bok"):
  - Lobbyn: värden väljer ⌨️ Skriva / 📖 Bok (`DR_GM`). Rum som står på `gm='tiles'` räknas som skriva (`drRoomGm`), och värdens app sätter om dem till `type` så gamla appar inte får brickor.
    **Nya rum börjar i ⌨️ Skriva** (`drawNew` anropar `draw_set_mode` 'type', utan rita12.sql 'ord' – servern har 'bok' som standard). Brickorna finns kvar i skisserna, Femkampens rita och Rita en mobil.
  - **Slag:** `RS_KIND` (en bokstav per `RSTORY`-index: b berättelse, p person, s sak – FYLL PÅ SIST), `KIND_TXT`, `rsKind`, `rsLabel` (knapptext: titel / kort namn ur `RS_NAME` / ordet), `rsRev`.
    29 nya **saker** sist i `RSTORY`/`RSTORY_BOOK`/`RS_LVL` (index 163–191, alla lätta: Båt, Krona, Sparv, Lamm, Fisk, Lejon, Kamel, Sköld, Hjälm, Träd, Ljus, Pärla, Varg, Kruka, Slunga, Tron, Kedjor, Staty,
    Nyckel, Ankare, Basun, Bokrulle, Tält, Hjärta, Skor, Fackla, Spjut, Måne, Bord – referenser kontrollerade mot `counts`, inga dubbla huvudord). Saker föreslås inte i bok-läget (`rsPick(...,noS)`).
    Tecknaren ser slaget på valknapparna och under "Rita: …".
  - **Gissarna ser slaget från start** (📖 BERÄTTELSE / 👤 PERSON / 🏺 SAK under "Vad ritar …?", bredvid skrivrutan när tangentbordet är uppe). Ingen SQL: tecknarens app skickar små "meta-drag"
    `{m:{k,h,h2}}` i `draw_stroke` (`drMetaSend`; gamla appar hoppar över drag utan punkter) som gissarna läser i `drMetaIn` → `DRAW.meta`. k = slag direkt (+ en gång till efter 8 s),
    **h = första bokstaven efter 30 s, h2 = mönster "J····  g··  p·  v······" efter 55 s** (`rsPattern`) – ersätter "Ordet har N bokstäver" (`drHelp`).
  - **Förslag medan man skriver** (`rsSuggest`/`rsIdx`, `drSugUpd`, raden `#drSugs`): upp till 8 knappar ur HELA listan inom slaget (inte ur svaret) som passar det man skrivit – huvudord, andra svar och ord i titeln;
    rätt bokstäver före ljudlikt, början av titeln ("d", "den f") räknas, ungefärliga träffar visas bara när inga rätt stavade finns, "+N till – skriv mer". **Ett tryck = en gissning** (`drGuessSg` skickar motivets huvudord).
    Fel: förslaget försvinner, "❌ Inte X" och 2,5 s paus (`DR_LOCK`); texten står kvar. Enter gissar bara om det finns ett enda förslag eller exakt det man skrivit, annars "👆 Tryck på rätt förslag".
    "båt" ger alltså Jesus går på vattnet / Fiskafänget / Stormen / Skeppsbrottet att välja mellan i stället för att räknas som rätt direkt. Tangentbordet uppe: förslagen i en rad som går att svepa, Gissa-knappen dold.
  - Är slaget okänt (tecknaren har en äldre app) visas förslag ur alla slag med ikon och Enter fungerar som förut (`drawCands`, allt som passar provas).
- Testat i headless Chrome mot låtsas-Supabase (tre mobiler): Med andra ord en mobil (tryck, paus, klockan still, ångra, tid ute under paus, lag-läget) och rum (namnknappar, bekräftelse, förlängd tur, skriven gissning);
  Måla (knappen, mjuk utzoomning, ingen knapp i barnbilderna); Rita live tre rundor (berättelse/person/sak, fel förslag, lås, Enter, visning), tangentbordsläget, ledtrådarna vid 30/55 s, utan rita12.sql, bok-läget,
  okänt slag. Alla 192 motiv går att hitta på huvudord, namn, titel och tre första bokstäverna (`node`). Vanliga, betan och barnsidan laddar utan JS-fel.
  **Inte provat: riktig databas, riktig telefon (tangentbordet, att fokus ligger kvar när man trycker på ett förslag), äldre appversion i samma rum.**
- `beta/index.html` och `barn/index.html` är fortfarande inte uppdaterade (byggda i `src/`).

## 2027-01-01 – 🧱 Babels torn: nytt spelläge, stapla våning på våning (LANSERAT i VANLIGA, flaggan `NEWTORN`, `torn.sql` för topplistan)
Henriks anteckning: "Nytt läge: låda på låda, kanske Babels torn-inspo … ett spel jag körde när jag var liten (Tower Bloxx) där man sätter block på block och till slut kan hela alltet välta.
Kan man kopiera det nästan likt utan att det blir problem juridiskt?" Hans svar på frågorna: **ren action med Babel-tema** (inga frågor) och **topplista ja**.
- **Juridiken (Claude är inte jurist):** spelidén/mekaniken – ett block i ett rep som man släpper på ett torn som gungar – är fri att använda. Det som är skyddat är ett annat spels namn, grafik, ljud,
  musik, figurer, texter och kod samt ett utseende som går att förväxla med originalet. Därför är ALLT här eget: namnet, Babel-temat, grafiken (ritas i canvas), ljuden (syntas), poängsystemet
  (lutning/tyngdpunkt) och koden. Använd aldrig namnet Tower Bloxx i texter eller marknadsföring. Inför Google Play/App Store kan det vara värt en kort kontroll med en jurist.
- **Egen fil `src/torn.js`** – `build_beta.py` lägger in den på raden `__TORN__` (direkt efter `__TK__`). Öppnas med `tornOpen()`. Ligger först på Lekar-sidan (`g5List`, id `torn`), som rad på startsidan
  under Med andra ord (`#torn12` i `home7`, "NYTT SPEL") och nås med länken `?torn` (`TORN_LINK`, används av "📤 Utmana en vän"). Android-bakåt: `#tnScr.on` i `bkHandle` (spel → paus → menyn → stängd).
  Stående läge, en kolumn på högst 520 px (datorn: mellanslag/Enter släpper). `window.TORN` = {L (logiken), S (läget), LB …} för test.
- **Spelet:** ett block svänger i ett rep (`hangPos`, svängtid `swingT` 2,6 s → 1,2 s vid 44 våningar). Tryck = släpp (`drop`; blocket tar med sig 15 % av farten i sidled, `INERT`).
  Landar det inom 47 % av bredden (`LAND`; 70 % på grunden) ligger det kvar, annars miss = ett av tre tegel (liv) bort. Inom 7,5 % (`PERF`) = PERFEKT: blocket rättas in, +10 p × sviten (högst 5),
  och **5 perfekta i rad ger ett tegel tillbaka**. Poäng: 10 per våning, +5 för "bra" (inom 20 %). Tornet gungar mer ju högre det är och ju mer det lutar (`swayA`) och får en knuff av sneda träffar (`q`/`qv`).
  - **Lutning** (`lean`): för varje fog räknas om tyngdpunkten för allt ovanför ligger inom stödet (`SUP` = 57,5 % av bredden). `G.L` = värsta fogen (mätaren LUTNING uppe i mitten, varning från 0,72:
    "⚠️ TORNET LUTAR – lägg nästa åt andra hållet"). `L ≥ 1` → **tornet välter**: först tippar allt ovanför fogen som inte håller, sen följer resten av tornet med och rasar ihop (`G.col`, två steg),
    kameran åker ner till marken och visar högen. Tre missar → "BYGGET STANNADE".
  - Våningarna byter utseende var tionde: soltorkat lertegel → bränt tegel → blå glasyr → vit kalksten → guld (`TIERS`, `spr`). Himlen går från dag till skymning (ca 40) och natt med stjärnor (ca 60).
    Streckade linjer i luften visar eget rekord och de närmaste på topplistan ovanför ("Valter · 41").
  - Startskärmen visar en förevisning (en bot bygger i bakgrunden), regler och topplistan. Slutrutan: våningar, poäng, rekord, topplista, "📤 Utmana en vän" (delar resultatet + länken `?torn`)
    och en ruta om berättelsen (1 Mos 11 med egna ord, `VS`, länk till kapitlet i Bibeln).
  - Ljud syntas med Web Audio (`snd`: drop, land, perf (stiger med sviten), bad, miss, warn, tip, crash, thud, mile, life); 🔊/🔇 uppe till höger (`vjb_torn_mute`). **Ingen har lyssnat på ljuden.**
  - Lokalt: rekord `vjb_torn_rec` {f,p}, antal spel `vjb_torn_n` (tipset "Tryck för att släppa blocket" de tre första gångerna).
- **Topplista (`torn.sql`)**: tabellen `tower_scores` (ett bästa resultat per profil: flest våningar, vid lika flest poäng) + RPC `tower_submit(p_code, p_floors, p_points)` och
  `tower_top(p_code, p_limit)` → `{rows:[{id,f,p}], n, me:{rank,f,p}}`. Dolda profiler (`__…`) visas inte. Rimlighetskontroll: 1–400 våningar, högst 60 p per våning. Resultatet är spelarens eget ord (går att fuska med, som allt annat här).
  **Utan SQL:en** fungerar spelet ändå: "Topplistan är inte igång än – ditt rekord sparas i mobilen så länge", och rekordet skickas upp automatiskt första gången topplistan finns (`lbLoad`).
  Körs i två delar, del 1 först (tabell + tower_submit), sen del 2 (tower_top). Provkörd i lokal Postgres 16 (rekord, lika våningar, lägre resultat, dold profil, ogiltiga värden, okänd kod, anon får inte läsa tabellen, går att köra flera gånger).
- **Balans** (simulerat i `node` med `require('./torn.js')`: `newGame/step/drop/botWant`, spelare som trycker ±20–120 ms fel): slarvig ca 7–15 våningar, vanlig 15–30, duktig 35–55, mycket duktig 50–90.
  Nästan alla spel slutar med att tornet välter om man inte lägger emot; med motvikt tar teglet slut ungefär lika ofta. **Inte provspelat av en människa** – lättast att skruva på: `swingT` (farten),
  `swayA` (gungningen), `LAND`/`PERF` (hur snett som går), `SUP` (hur lätt det välter), `INERT`.
- Testat i headless Chrome mot låtsas-Supabase: startsidan/Lekar-sidan, förevisningen, spel med bot (12 våningar, sned → lutar → välter → resultat, tre missar, paus/fortsätt/avsluta, ✕ och Android-bakåt),
  topplistan (rekord skickas, "Du" på rätt plats, utan SQL → med SQL), `?torn` som ny besökare (gäst), riktigt tryck på skärmen, liten mobil 360×640, dator 1280×800, alla fem utseenden + natt (8–68 våningar),
  ras från 68 våningar, ljud på. Inga JS-fel; vanliga, betan och barnsidan laddar.
  **Inte provat: riktig telefon (känslan, ljudet, prestanda på äldre mobiler), riktig databas.**
- `beta/index.html` och `barn/index.html` är fortfarande inte uppdaterade (byggda i `src/`).

## 2027-01-01 kväll – 📱 Surfplatta/iPad: hela Versjakten i iPad-storlek (BARA BETAN, flaggan `TAB9`, ingen SQL)
Henrik: "gör nu hela Versjakten till storleken av en iPad om man har det, speciellt rita gissa-läget och när man fyller i färger, och hemsidan är dålig."
("Hemsidan" tolkades som startsidan i appen.) Före: på iPad låg allt i en 440 px bred mobilspalt mitt på skärmen, ritytan var högst 520 px och i liggande läge
hamnade Måla-färgerna under skärmkanten. Byggt i betan först (stor ändring, går inte att prova på riktig iPad härifrån).
- **Tre egna filer** som `build_beta.py` lägger in i mallen: `src/tab_head.js` (i `<head>` direkt efter viewport-taggen, platsen `__TABHEAD__`),
  `src/tab.css` (sist i stilmallen, `/*__TABCSS__*/`) och `src/tab.js` (i skriptet, raden `__TABJS__` efter `__TORN__`).
  Flaggan står överst i tab_head.js: `var TAB9=__IS_BETA__;` → sätter klassen `tab9` på `<html>` (ALL css i tab.css kräver `html.tab9`) och `VJTAB.flag`
  (`const TAB9` i skriptet). **Lansera i vanliga = byt `__IS_BETA__` mot `true` på den raden**, bygg och kopiera ut. Med flaggan av är vanliga bygget
  bild för bild identiskt med det som låg ute (jämfört på 15 skärmar i mobil-, iPad- och datorstorlek).
- **Skalningen (tab_head.js) – det som gör HELA appen större:** på pekskärmar med kortsida ≥ 704 px sätts viewport-taggen till `width=<fönsterbredd/skala>`
  så att sidan ritas 640 px bred i stående läge och webbläsaren förstorar den till hela skärmen. Skalan = kortsidan/640, högst 1,5
  (iPad 10,9": 1,28 → sidan är 640×864 stående och 921×583 liggande i Safari · iPad mini 1,16 · iPad Pro 12,9" 1,5). Sidan själv märker bara att skärmen är
  "640 bred": `innerWidth`, `100dvh`, pekpunkter och mediafrågor räknas i de nya måtten, så alla skärmar följer med utan egna ändringar.
  `window.VJTAB = {flag,on,s,w,rw,fail}`. Mobiler (även liggande), små plattor (< 704), smala delade fönster (< 600) och datorer skalas inte.
  - Fönstrets verkliga bredd mäts oskalat vid start; därefter räknas den ur `visualViewport` (bredd × skala). Räknar en webbläsare skalan från 1 mäts det om
    när plattan vrids (`remeasure`: vanlig storlek en kort stund, mät, skala igen).
  - **Skydd:** blir layoutbredden inte den vi bad om (`check`, 0,7 s efter varje ändring; två försök) eller ändras taggen fler än 8 gånger på 4 s → vanlig storlek,
    och felet minns i `vjb_tabfail` (användaragent|tid) i 14 dagar. Känt fall: **iPadOS 16.4–16.7 har ett WebKit-fel (bugg 258663) som struntar i en bredd som är
    smalare än skärmen** – där blir det alltså vanlig storlek, men den breda layouten nedan gäller ändå. Adressen `?noscale` stänger av, `?scale` provar igen,
    **`?tabinfo` visar en ruta med alla mått längst ner (be om en skärmbild av den om något ser fel ut på en riktig platta).**
  - Eftersom sidan är förstorad ritas ritytorna med fler punkter: `cvRes()` ger 1600 i stället för 900/1200 (`<canvas width=…>` i skisserna och live),
    `tabS()` multiplicerar 3D-vyns `setPixelRatio` i Sist kvar, och `torn.js` räknar `dpr × VJTAB.s`.
- **Layouten (tab.css)** har två lägen i sidans egna mått: **BRED** = fönstret ≥ 600 px och skärmens kortsida ≥ 600 px (`min-device-width/-height`, så mobiler
  aldrig kommer med och tangentbordet inte ändrar något) och **LIGGANDE** = BRED + ≥ 800 px och bredare än högt (23/20). Gäller även datorer och plattor där
  skalningen inte går (då i vanlig storlek). `.screen` och nedre menyn är 620 px i stället för 440, Lätt läge 600.
- 🎨 **Rita & gissa (alla skärmar med `.dcanvas` direkt i `#drawScr`/`#dgScr`: live, skisser, Rita en mobil, Femkampen):** `tabCvFit()` i tab.js räknar ut ritytan
  och sätter klass + `--cv`. **Stående (`cvp`):** så bred som får plats när allt annat fått sin höjd (förslagsraden 2 rader och gissningsflödet har reserverad
  plats så ytan inte hoppar; ändringar < 8 px hoppas över) – tecknaren får ca 590–616 av 640 px. **Liggande (`cvl`):** ritytan till höger över hela höjden
  (563 px av 583), allt annat i en spalt på minst 300 px till vänster; gäller även med tangentbordet uppe (`drKb` lämnar över till `tabCvFit`).
  `.dcanvas{flex:none}` så ytan aldrig trycks ihop till en rektangel (det hände förut på låga skärmar). Skärmar utan rityta (lobby, val) ligger i en 620-spalt.
- 🖍️ **Måla (`tabMlFit()`):** **stående (`mlp`)** – bilden tar det som blir över när zoomraden och färgknapparna fått sin höjd, så allt syns utan att rulla
  (klar bild: minst 62 % av höjden). **Liggande (`mll`)** – bilden till höger över hela höjden, rubrik, zoomrad och färger (52 px, fem i bredd) i en spalt till
  vänster. Listan: 3 bilder i bredd stående, 5 liggande.
- 🏠 **Startsidan:** `#s-home .scroll` är ett rutnät. Stående: dagens vers och Rita & gissa över hela bredden, spelraderna (`.mrow`) som rutor i två spalter.
  Liggande: tre spalter – dagens vers till vänster, Rita & gissa i mitten, rutorna fyller resten (`grid-auto-flow:dense`). Allt okänt spänner över hela bredden.
  Alla lekar (`#gamesBody`) i två spalter i liggande läge.
- 🧸 **Barnläget:** `renderKids` sätter `data-kv` (vyn) på `#s-kids`. Menyn och berättelselistan 2 spalter (3 liggande), memory 10 par med 5 kort i bredd
  (7 liggande; gränsen i `m6Start` är 600 px på platta), berättelsetavlan till vänster med texten bredvid i liggande läge.
- 🧱 **Babels torn:** spelplanen hålls hög och smal (`#tnCol{max-width:min(520px,62dvh)}`) – annars syns bara ett par våningar i liggande läge.
- **Testat** i headless Chrome med iPad-mått (pekskärm, skärm 820×1180, fönster 820×1106/1180×746 = Safari, 820×1180/1180×820 = hemskärmsapp; även iPad mini
  och Pro 12,9"): skärmbilder av startsidan, Lekar, Jag, spelvyn, Lätt läge, inloggningen, profil, alla barnvyer, Måla (lista, bild, klar bild), Rita live alla
  faser (lobby, välj, rita, gissa, rätt, visning), Rita en mobil (rita + brickor), Lekar-rummen, Med andra ord, Babels torn, Tidernas krig. Streck ritade med
  pekaren hamnar exakt rätt (0,1–0,9 av ytan) i båda riktningarna, fält målas med tryck, zoom fungerar, tangentbordsläget (iPad-modell: bara synliga ytan
  krymper) i båda riktningarna, vridning fram och tillbaka, delat fönster 400/694 px, webbläsare som struntar i bredden (→ vanlig storlek, minns det),
  webbläsare som räknar skalan från 1 (→ mäter om vid vridning), dator 1366×768. Alla tidigare tester går igenom på båda byggena, och betan är bild för bild
  oförändrad i mobilstorlek (390×844, 360×640, 430×932 och liggande 844×390).
  **INTE testat: riktig iPad/Safari** – skalningen bygger på hur Safari tolkar viewport-taggen och på `visualViewport`; skydden ovan ska ta hand om det om det
  inte stämmer, men känsla, skärpa, tangentbord och vridning på riktig platta är oprovat. Inte heller Android-platta.
- Inte gjort: Lekar-rummen och Med andra ord sträcks bara ut i liggande läge (ingen egen layout), Babels torn har mörka kanter vid sidorna.
- `beta/index.html` är uppdaterad (och har därmed allt som lanserats i vanliga sedan 30 dec). **`index.html` (vanliga) och `barn/index.html` är INTE rörda** –
  barnsidan länkas från vanliga startsidan och räknas som skarp; den saknar fortfarande Babel-bilden, zooma ut-knappen och surfplatteläget.

## Önskemål om arbetssätt
- Svenska, korta och raka svar. Rätta mig när jag har fel. Gissa inte om knappar/menyer.
- Bolla idéer och visa skisser/skärmbilder innan större ändringar.
- Sedan 2026-12-15: testa i betan först och rör inte vanliga versionen utan att Henrik säger till (2026-12-08–14 gick allt direkt ut; ca 40 spelare som Henrik känner).

## Idéer som inte är gjorda än
- **Prio 2 (Henrik 2026-12-15):** personlig duellsida "Valter vs Henke" – ställning mot en person och vem som vann vad (efter en duell är det svårt att se poäng och vinnare), två figurer i 3D, bjud in till lekar därifrån.
- **Rita & gissa för barn** (Henrik 2026-12-22, efter Måla): lätta ord med bild, gissa med tre stora knappar i stället för att stava, ingen klocka, stjärnor; barn ska bara se granskade teckningar och barnens egna ska inte ut i allmänna flödet.
- Skisser: topplista (snabbast idag), direktlänk `?skiss` från notisen till "Dina teckningar", fler ord.
- Rita & gissa live: bjud in gruppmedlemmar direkt med notis, fler omgångar.
- Lätt läge i Blint bokmärke (boknamn synliga) – kräver ny duelltyp i `create_duel`.
- Dela-bild med ✅❌-stegen efter Blint bokmärke.
- Fler notiser: nytt i gruppchatten, någon slog ditt rekord.
- Fler spellägen: Lag-duell i gruppen, Blixt (60 s, så många verser som möjligt), Bok-gissaren (bara bok), Veckans turnering.
- Se gissningar från tidigare dagar (finns bara för dagens verser nu).
- Stänga luckan så att gruppnamn/medlemmar/gruppoäng bara syns för medlemmar.
- Moderering av chatten (ordfilter / anmäl-knapp till admin).
- Fler verser, Swish-gåva, gratis/reklamfritt under 18.
- Liten datafix: Joh 4:24 har ett extra citattecken i verstexten.
