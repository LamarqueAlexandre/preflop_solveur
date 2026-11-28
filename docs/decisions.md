# Journal de décisions

Ce journal consigne les décisions qui touchent le modèle de jeu, la validation ou l'organisation du projet (constitution, « Workflow de développement »). Une décision n'est jamais modifiée après coup : on en ajoute une nouvelle qui la **remplace**, et on met à jour le statut de l'ancienne.

**Format** : contexte → décision → alternatives écartées → conséquences.

**Statuts** : *Proposée* (en attente de validation dans une PR), *Acceptée*, *Remplacée par D-xxx*, *Abandonnée*.

> **Note** : les alternatives écartées de D-001 à D-008 ont été reconstituées a posteriori lors de la rédaction de ce journal (le plan ne les listait pas). Elles sont à relire.

---

## D-001 — Mesure d'exploitabilité : NashConv

- **Date** : 2026-11-26 · **Statut** : Acceptée · **Liens** : FR-010, SC-001, SC-002.3

**Contexte.** FR-010 demande une exploitabilité « en pourcentage du pot de départ » et un seuil de publication, sans préciser la mesure. À 3 joueurs, CFR n'a aucune garantie théorique de convergence vers un équilibre de Nash : la mesure d'exploitabilité est donc le seul certificat d'équilibre.

**Décision.** L'exploitabilité est le **NashConv** : la somme, sur les trois joueurs, de `EV(meilleure réponse) − EV(stratégie actuelle)`. Elle est exprimée en % du pot de départ (1,5bb). Une solution est publiable si NashConv < 0,5 %.

**Alternatives écartées.**
- *Exploitabilité moyenne par joueur (NashConv / 3)* : plus flatteuse d'un facteur 3 pour le même seuil, et moins standard dans la littérature.
- *Gain maximal d'un seul joueur* : ignore les écarts des deux autres joueurs.

**Conséquences.** Le calcul de meilleure réponse (#20) sert à la fois à l'exploitabilité et, avec verrouillages, à l'exploitation (#27). Toute exploitabilité affichée reste relative au modèle (principe II).

---

## D-002 — Normalisation de la réalisation d'équité

- **Date** : 2026-11-26 · **Statut** : Acceptée · **Liens** : FR-007, FR-008

**Contexte.** Appliquer un facteur de réalisation Rᵢ à l'équité de chaque joueur ne redistribue pas exactement le pot : la somme des Rᵢ·eqᵢ diffère en général de 1. Le jeu cesse alors d'être à somme constante, ce qui fausse l'équilibre.

**Décision.** Au flop, la part de pot du joueur i vaut `Rᵢ·eqᵢ / Σⱼ Rⱼ·eqⱼ`. Le pot est toujours entièrement redistribué.

**Alternatives écartées.**
- *Part brute Rᵢ·eqᵢ, sans normalisation* : crée ou détruit des jetons ; le jeu n'est plus à somme constante.
- *Normalisation additive (répartir l'écart à parts égales)* : peut produire des parts négatives pour les mains faibles.

**Conséquences.** Les facteurs n'ont de sens que relativement les uns aux autres. La somme des EV des joueurs est nulle à chaque terminal (critère de test de #18).

---

## D-003 — Précision des équités (révision de SC-003)

- **Date** : 2026-11-26 · **Statut** : Acceptée · **Liens** : FR-006, SC-003

**Contexte.** La formulation initiale de SC-003 (« moins de 0,1 point ») ne précisait pas s'il s'agissait d'un écart moyen ou maximal. Un écart maximal de 0,1 point sur toutes les confrontations imposerait un nombre de tirages Monte-Carlo très élevé.

**Décision.** Sur au moins 1 000 triplets de classes comparés à l'énumération exhaustive : écart **moyen** < 0,1 point et écart **maximal** < 0,3 point.

**Alternatives écartées.**
- *Écart maximal < 0,1 point* : coût de calcul disproportionné pour un gain négligeable sur les stratégies.
- *Énumération exhaustive complète des tenseurs* : coût prohibitif (à confirmer par le spike, #8).

**Conséquences.** SC-003 est réécrit dans la spec. Le nombre de tirages est calibré par le spike (#8).

---

## D-004 — Validation push/fold sans chart 3-max (révision de SC-002)

- **Date** : 2026-11-26 · **Statut** : Acceptée · **Liens** : SC-002, constitution principe V

**Contexte.** La version initiale de SC-002 et la constitution (1.0.0, principe V) prévoyaient une comparaison à des charts de Nash push/fold 3-max chipEV publiées. Aucune chart de ce type n'est disponible.

**Décision.** La solution push/fold est validée de trois façons :
1. **Sous-cas heads-up** : le BTN est forcé à folder ; les ranges SB et BB sont comparées aux charts de Nash push/fold heads-up chipEV publiées, sur au moins trois profondeurs, avec moins de 2 % d'écart en fréquence.
2. **Implémentation indépendante** : un *fictitious play* écrit séparément sur l'arbre push/fold 3-max ; moins de 2 % d'écart en fréquence de push avec le solveur principal, sur au moins trois profondeurs.
3. **Certificat d'équilibre** : NashConv < 0,5 % du pot de départ.

**Alternatives écartées.**
- *Charts 3-max ICM* : modèle différent (ICM et non chipEV), comparaison non pertinente.
- *Certificat NashConv seul* : vérifie la cohérence interne du solveur, mais pas l'exactitude du modèle de jeu (règles, équités).

**Conséquences.** Constitution amendée en 1.0.1 (principe V). Issues #21 et #22.

---

## D-005 — Règles d'arbre complémentaires à FR-004

- **Date** : 2026-11-26 · **Statut** : Acceptée · **Liens** : FR-004, FR-005

**Contexte.** FR-004 et FR-005 laissent trois situations non définies : la réponse à une relance d'isolation, la possibilité pour un limper relancé de sur-relancer, et la profondeur maximale des relances.

**Décision.**
- Face à une relance d'isolation, le joueur dispose du jeu d'actions « face à une relance » de sa tranche.
- Un limper relancé peut sur-relancer.
- Au plus un 4-bet, toujours all-in.

**Alternatives écartées.**
- *Limper relancé limité à fold / call* : interdirait le limp-reraise, une ligne réelle en Expresso.
- *5-bet autorisé* : à 25bb maximum, un 4-bet non all-in laisse trop peu derrière pour qu'un 5-bet soit autre chose qu'un all-in ; agrandit l'arbre sans valeur.

**Conséquences.** Issues #15 et #16.

---

## D-006 — EV gagnée par la meilleure réponse

- **Date** : 2026-11-26 · **Statut** : Acceptée · **Liens** : FR-016, SC-007

**Contexte.** FR-016 demande « l'EV gagnée » par la meilleure réponse sans dire par rapport à quoi.

**Décision.** EV gagnée = EV(meilleure réponse contre les vilains verrouillés) − EV(stratégie d'équilibre du héros contre ces **mêmes** vilains verrouillés). Calculée main par main et au total, en bb/main.

**Alternatives écartées.**
- *Comparer à l'EV d'équilibre contre des vilains à l'équilibre* : mélange deux effets, l'erreur du vilain et l'adaptation du héros. La mesure retenue isole le gain dû à l'adaptation.

**Conséquences.** Sans verrouillage, l'EV gagnée est nulle sur une solution convergée (critère de test de #27).

---

## D-007 — Convention d'EV

- **Date** : 2026-11-26 · **Statut** : Acceptée · **Liens** : FR-011

**Contexte.** Une EV peut se mesurer depuis le début de la main ou depuis le nœud courant, en comptant ou non les blinds postées.

**Décision.** EV = gain net en bb depuis le début de la main, les blinds postées comptant comme investies.

**Alternatives écartées.**
- *EV depuis le nœud courant* : rend les EV de nœuds différents non comparables.
- *Blinds non comptées* : fold en SB afficherait 0 au lieu de −0,5bb, ce qui masque le coût réel.

**Conséquences.** Fold en SB = −0,5bb ; fold en BB après un open = −1bb. La somme des EV des trois joueurs est nulle.

---

## D-008 — Notation de l'entraînement

- **Date** : 2026-11-26 · **Statut** : Acceptée · **Liens** : US4, FR-025

**Contexte.** US4 demande une note « meilleure action / imprécision / erreur » sans seuils.

**Décision.** Meilleure action si perte < 0,05bb ; imprécision de 0,05 à 0,25bb ; erreur si perte ≥ 0,25bb. Seuils paramétrables. Une action à fréquence d'équilibre non nulle compte comme correcte.

**Alternatives écartées.**
- *Seuils relatifs (en % du pot)* : moins lisibles pour l'utilisateur, qui raisonne en bb.

**Conséquences.** Issue #33.

---

## D-009 — Placement de la logique d'entraînement au lot 8

- **Date** : 2026-11-26 · **Statut** : Acceptée · **Liens** : US4, constitution principe IV

**Contexte.** Le plan (§ 3.8) place le tirage des spots, la perte d'EV et la notation dans `engine/training`, mais aucun lot du § 7 ne contenait ce travail.

**Décision.** `engine/training` est développé au lot 8, juste avant la route `/training/sessions` qui l'expose.

**Alternatives écartées.**
- *Lot 7* : regroupé avec la meilleure réponse, sans lien fonctionnel.
- *Dans l'API* : interdit par le principe IV (logique de poker).

**Conséquences.** Issue #33, avant #34. Plan § 7 mis à jour.

---

## D-010 — Calcul des tenseurs d'équité : Numba et Monte-Carlo simple

- **Date** : 2026-11-26 · **Statut** : Acceptée · **Liens** : FR-006, SC-003, D-003, constitution principe VI

**Contexte.** Le plan (§ 3.2) prévoyait un Monte-Carlo stratifié par motif de couleurs, d'environ 1 h de calcul, et Numba « seulement si le spike le justifie ». Le spike #8 ([notes/spike-equites.md](notes/spike-equites.md)) a mesuré :
- **Nombre de tirages** : pour respecter D-003, il faut environ **450 000 tirages par trio**. C'est le critère d'écart maximal < 0,3 point sur 3 000 valeurs qui l'impose.
- **Temps de calcul** : en NumPy, environ **1 390 h** pour les 818 532 trios réalisables. Avec un prototype Numba sur 12 threads, environ **4,3 h**, soit 320 fois plus rapide.
- **Stratification par couleurs** : aucun gain (variance ×1,002). L'incertitude vient presque entièrement du board.
- **Référence exhaustive (#10)** sur 1 000 trios, avec réduction par symétries de couleurs : environ 10 h en NumPy, environ 23 min avec Numba sur un seul thread.

Le budget accepté pour la construction du tenseur est **une nuit** (environ 8 h).

**Décision.**
1. `numba` devient une dépendance d'exécution du moteur. Elle est ajoutée dès l'issue #8, à la demande du propriétaire du projet, et sera utilisée pour la première fois dans l'issue #10.
2. E₃ et E₂ sont calculés par un Monte-Carlo **simple** : trio de combos compatibles tiré uniformément, puis board tiré uniformément. On fait 450 000 tirages par trio, dans une seule passe qui donne E₃ et E₂ en même temps. Le calcul est parallélisé par trio, chaque trio ayant sa propre graine dérivée de la graine globale (principe III).
3. L'énumération de référence (#10) utilise l'évaluateur rapide (noyau Numba) et la réduction par symétries de couleurs.
4. Le noyau Numba est une seconde implémentation de `evaluate_batch`, testée contre lui. `evaluate_batch` reste dans le moteur.

**Alternatives écartées.**
- *Pur NumPy* : 58 jours de calcul, ou une erreur d'environ 0,9 point si l'on se limite à une nuit. Incompatible avec D-003.
- *Monte-Carlo stratifié par couleurs* : gain mesuré nul, pour une complexité supplémentaire.
- *Tenseur entièrement exact (énumération)* : environ 40 h estimées avec Numba. Hors du budget d'une nuit, et inutile pour D-003. Option à rouvrir plus tard si besoin.
- *Table de type Two Plus Two (130 Mo)* : non mesurée. Numba suffit à tenir le budget, sans fichier de données supplémentaire.

**Conséquences.** Le temps de construction attendu passe d'environ 1 h à **4 à 5 h** sur la machine de développement. Le plan § 3.2 et § 8 est mis à jour. Les issues #10, #11 et #12 suivent cette méthode.

---

## D-011 — Interprétation des sizings de FR-004

- **Date** : 2026-11-27 · **Statut** : Acceptée · **Liens** : FR-004, FR-005, cas limite « relance qui engage la quasi-totalité du stack »

**Contexte.** FR-004 décrit les sizings par tranche (« 2x », « 3-bet à 3x la relance », « 3bb + 1bb par limper supplémentaire », « < 1bb derrière ») sans préciser leur base de calcul.

**Décision.**
1. **« 2x », « 2,5x »** : relance **à** 2bb et 2,5bb au total (montant total engagé par le relanceur, BB comprise).
2. **« 3-bet à 3x la relance »** : 3-bet à 3 fois le montant total de la relance. Une ouverture à 2,5bb donne un 3-bet à 7,5bb.
3. **Relance d'isolation « 3bb + 1bb par limper supplémentaire »** : 3bb au total face à un limper, 4bb face à deux. La complète de la SB compte comme un limp.
4. **Conversion en all-in** : une relance est remplacée par un all-in si le stack restant après la relance est **strictement** inférieur à 1bb. Avec exactement 1bb derrière, la relance est conservée.

**Alternatives écartées.**
- *« 2x » = relance de 2bb en plus de la BB (soit 3bb au total)* : contraire à l'usage courant (« min-raise »).
- *« 3x la relance » = 3 fois l'incrément de la relance* : moins usuel, et donne des 3-bets plus petits que ceux observés en Expresso.
- *Complète de la SB non comptée comme limp* : la SB qui complète met le même montant qu'un limper et reste dans le pot ; la relance d'isolation doit en tenir compte.
- *Seuil inclusif (≤ 1bb)* : arbitraire ; le seuil strict garde la relance quand elle laisse exactement 1bb.

**Conséquences.** Issue #13 (`GameConfig`, table de sizings), puis #15 et #16 (construction de l'arbre).

---

## D-012 — Format et profil de réalisation par défaut

- **Date** : 2026-11-27 · **Statut** : Acceptée · **Liens** : FR-007, FR-008, D-002, D-005, issue #17

**Contexte.** FR-008 exige un profil de réalisation par défaut, documenté, avec des facteurs qui se rapprochent de 1 quand la tranche raccourcit. Aucune table publiée ne couvre le 3-max à 25bb ou moins. Il faut aussi fixer le format du profil et le sens des dimensions de FR-007.

**Décision.**
1. **Format** : fichier JSON (`format_version` 1) avec `name`, `version`, `description` et une liste d'entrées `(players, pot_type, tranche, position, factor)`. Le profil par défaut est livré avec le moteur (`engine/realization/profiles/default.json`).
2. **Grille complète** : un profil couvre les 45 contextes (18 à 2 joueurs, 27 à 3 joueurs), y compris ceux que les sizings par défaut ne rendent pas atteignables (par exemple un pot relancé au flop en tranche short). Les sizings étant configurables (FR-004), ce qui est atteignable dépend de la configuration.
3. **Sens des dimensions** :
   - type de pot : niveau de relance 0 → limpé, 1 → relancé (isolation comprise), 2 → 3-beté ;
   - le niveau 3 (4-bet, toujours all-in, D-005) n'a pas de type de pot : aucun pot 4-beté n'atteint le flop avec des stacks égaux. Le cas des stacks inégaux est reporté à la V2 ;
   - position au flop : ordre de parole SB, BB, BTN ; à 2 joueurs `oop`/`ip`, à 3 joueurs `first`/`middle`/`last`.
4. **`hand_category` (V2)** : clé optionnelle d'une entrée, qui précise l'entrée de base du même contexte. Elle est chargée et validée, mais ignorée au MVP (un facteur par contexte).
5. **Valeurs par défaut** (version 1.0.0), heuristiques, justifiées dans [notes/realisation-equite.md](notes/realisation-equite.md) :

|  | 2j IP | 2j OOP | 3j first (SB) | 3j middle (BB) | 3j last (BTN) |
|---|---|---|---|---|---|
| short limpé | 1,03 | 0,97 | 0,96 | 0,99 | 1,04 |
| short relancé | 1,02 | 0,98 | 0,97 | 0,99 | 1,03 |
| short 3-beté | 1,00 | 1,00 | 1,00 | 1,00 | 1,00 |
| medium limpé | 1,07 | 0,93 | 0,91 | 0,97 | 1,08 |
| medium relancé | 1,05 | 0,95 | 0,93 | 0,98 | 1,06 |
| medium 3-beté | 1,02 | 0,98 | 0,97 | 0,99 | 1,02 |
| deep limpé | 1,10 | 0,90 | 0,87 | 0,95 | 1,12 |
| deep relancé | 1,08 | 0,92 | 0,90 | 0,96 | 1,10 |
| deep 3-beté | 1,03 | 0,97 | 0,96 | 0,99 | 1,03 |

**Alternatives écartées.**
- *N'exiger que les contextes atteignables* : plus précis, mais couple le profil à la table de sizings d'une configuration.
- *Tous les facteurs à 1 (équité brute)* : ignore l'avantage de position, que FR-007 demande de modéliser.
- *Valeurs tirées des ordres de grandeur à 100bb* : surestiment l'effet de la position à faible SPR.
- *Dimension « agresseur préflop »* : réelle, mais absente de FR-007. Piste pour la V2, à côté de `hand_category`.

**Conséquences.** Les valeurs terminales du flop (#18) utilisent `pot_type_of`, `flop_positions` et `factor`. Le test de sensibilité (#29, SC-009) fera varier ces valeurs de ± 0,1. Toute modification des valeurs donne une nouvelle version du profil et une nouvelle décision.

---

## D-013 — Flop avec un joueur déjà à tapis : reporté à la V2

- **Date** : 2026-11-27 · **Statut** : Acceptée · **Liens** : FR-007, D-002, D-012, issue #18

**Contexte.** Avec des stacks inégaux, un joueur peut être à tapis alors que deux autres, qui ont encore des jetons, vont au flop (par exemple : stacks 5/10/10, le BTN est à tapis pour 5bb, la SB et la BB paient). Le pot principal se joue alors jusqu'au bout sans décision du joueur à tapis, et le pot annexe se dispute au flop. Aucune règle du modèle ne dit comment combiner l'équité exacte et la réalisation dans ce cas. Avec des stacks égaux (MVP), ce cas n'existe pas : un joueur à tapis met tous les autres à tapis.

**Décision.** Le calcul des valeurs terminales lève une erreur explicite (`NotImplementedError`) sur un terminal de flop dont un joueur vivant est à tapis. Les showdowns avec pots annexes restent entièrement gérés.

**Alternatives écartées.**
- *Réalisation sur tous les pots* : contraire au principe II pour la part à tapis du joueur à court de jetons.
- *Équité exacte sur le pot principal, réalisation sur le pot annexe* : plausible, mais c'est une nouvelle règle du modèle, à décider avec les stacks inégaux.

**Conséquences.** À traiter avec les stacks inégaux (V2), par une nouvelle décision.

---

## D-014 — Paramètres par défaut du Discounted CFR

- **Date** : 2026-11-27 · **Statut** : Acceptée · **Liens** : FR-009, FR-012, issue #19

**Contexte.** Le Discounted CFR (Brown & Sandholm, 2019) dépend de trois paramètres : α (discount des regrets positifs), β (discount des regrets négatifs) et γ (poids de la stratégie moyenne). Ce sont des paramètres de convergence : ils entrent dans l'empreinte d'une solution (FR-012).

**Décision.**
1. **α = 1,5, β = 0, γ = 2**, valeurs recommandées par l'article. À la fin de l'itération t, les regrets cumulés positifs sont multipliés par t^α / (t^α + 1), les négatifs par t^β / (t^β + 1), et la somme des stratégies par (t / (t + 1))^γ.
2. **Mises à jour alternées** dans l'ordre de parole : BTN, SB, BB. Chaque joueur voit la stratégie déjà mise à jour des précédents.

**Alternatives écartées.**
- *CFR+ (regrets négatifs remis à 0 à chaque itération)* : correspond à un cas limite de DCFR (β → −∞), moins performant que les valeurs retenues au poker selon l'article.
- *Mises à jour simultanées* : convergence plus lente en pratique.

**Conséquences.** Les paramètres sont modifiables (`DCFRParams`), et seront enregistrés avec chaque solution (#24).

## D-015 — Critère d'arrêt de la résolution

- **Date** : 2026-11-28 · **Statut** : Acceptée · **Liens** : FR-009, FR-010, FR-012, SC-001, issue #23

**Contexte.** Le DCFR (D-014) n'a pas de critère d'arrêt naturel, et il n'a aucune garantie de convergence à 3 joueurs. Les mesures faites sur l'arbre complet avec les vrais tenseurs donnent, à 20bb, un NashConv de 0,27 % après 100 itérations et de 0,026 % après 300, à environ 0,5 s par itération. Ce critère est un paramètre de convergence : il entre dans l'empreinte d'une solution (FR-012).

**Décision.**
1. La résolution enchaîne des blocs de **100 itérations**. Après chaque bloc, elle mesure le NashConv de la stratégie moyenne.
2. Elle s'arrête au premier contrôle où NashConv < **0,1 %** du pot de départ, ou au plus tard après **2 000 itérations**.
3. Une solution reste publiable si NashConv < 0,5 % (D-001). Une solution arrêtée à 2 000 itérations au-dessus de ce seuil est marquée non conforme.

**Alternatives écartées.**
- *Nombre fixe d'itérations* : plus simple, mais gaspille du temps aux faibles profondeurs et ne garantit rien aux fortes profondeurs.
- *Cible à 0,5 %, égale au seuil de publication* : aucune marge face au bruit des équités Monte-Carlo (SC-003) et aux petits changements de modèle.
- *Contrôle à chaque itération* : chaque mesure de NashConv coûte environ une itération, ce qui doublerait la durée de calcul.

**Conséquences.** `SolveParams` porte ces valeurs, qui restent modifiables (`engine solve --target --max-iterations --check-every`). Elles seront enregistrées avec chaque solution (#24).

## D-016 — Empreinte des solutions et format de stockage

- **Date** : 2026-11-28 · **Statut** : Acceptée · **Liens** : FR-012, FR-013, principes III et VII, issue #24

**Contexte.** FR-012 identifie une solution par l'empreinte de sa configuration : stacks, blinds, arbre, profil de réalisation, paramètres de convergence et version du moteur. Le batch (#25) s'appuiera sur cette empreinte pour sauter les solutions déjà calculées. Elle doit donc changer dès qu'une entrée du calcul change.

**Décision.**
1. **Empreinte** = SHA-256 du JSON canonique (clés triées, sans espaces, montants toujours en flottants, entrées du profil triées) de : la config (sizings compris), l'arbre (tous ses nœuds), le **contenu** du profil (et pas seulement son nom), les paramètres de convergence (D-014, D-015), la version du moteur, **l'empreinte des tenseurs d'équité** (SHA-256 de W, E3 et E2) et une version du schéma d'empreinte (1).
2. **Les tenseurs d'équité font partie de l'empreinte**, en plus de la liste de FR-012. Deux jeux de tenseurs différents donnent deux solutions différentes. Sans eux, un batch relancé après un nouvel `equity build` sauterait des solutions devenues fausses.
3. **Stockage (format 1)** : un dossier `<empreinte>/` par solution.
   - `manifest.json` contient les métadonnées, la config, l'arbre, le profil, les paramètres, l'exploitabilité et le statut. Il contient aussi le SHA-256 de `arrays.npz`, vérifié à la lecture.
   - `arrays.npz` (compressé) contient la stratégie concaténée dans l'ordre de l'arbre, les reaches, la masse adverse, les EV et la masse des mains.
   - L'arbre est stocké avec la solution, pour qu'une solution ancienne reste lisible même si le constructeur d'arbre change.
4. **Les dossiers font foi.** L'index `index.sqlite` n'est qu'un cache, reconstructible par `rebuild_index`. L'écriture passe par un dossier `.tmp-*` renommé à la fin. Enregistrer une empreinte déjà présente ne réécrit rien.

**Alternatives écartées.**
- *S'en tenir à la liste de FR-012, sans les tenseurs* : le batch ne serait plus fiable après un recalcul des équités.
- *Reconstruire l'arbre depuis la config à la lecture* : une solution ancienne deviendrait illisible ou fausse dès que `build_tree` évolue.
- *Index SQLite comme source de vérité* : une coupure entre l'écriture des fichiers et celle de l'index laisserait un état incohérent, impossible à réparer.
- *Une clé npz par nœud* : plus lisible, mais des centaines d'entrées par fichier.

**Conséquences.** Changer la version du moteur (aujourd'hui 0.1.0) change toutes les empreintes et fait recalculer toute la bibliothèque. On ne la change donc que lorsque le calcul change. Une solution à 20bb pèse environ 2,7 Mo, soit moins de 60 Mo pour les 23 profondeurs.

## D-017 — Entraînement : tirage des spots, action mixte et score

- **Date** : 2026-11-28 · **Statut** : Acceptée · **Liens** : US4, FR-025, D-008, issue #33

**Contexte.** D-008 fixe les seuils de notation et dit qu'« une action à fréquence d'équilibre non nulle compte comme correcte ». Or la stratégie moyenne du DCFR donne des fréquences minuscules (de l'ordre de 0,001) à presque toutes les actions : prise au pied de la lettre, la règle compterait presque tout comme juste. US4 ne dit pas non plus comment tirer les spots ni comment calculer le score.

**Décision.**
1. **Action mixte** : une action jouée **au moins 1 %** du temps à l'équilibre (seuil `mixed_frequency`, paramétrable) est notée « meilleure action ». La perte d'EV affichée reste la perte réelle, par exemple 0,02bb, et sert au bilan.
2. **Tirage** : une profondeur est tirée uniformément parmi celles qui respectent les filtres. Un couple (nœud, main) du héros est ensuite tiré avec sa fréquence réelle dans le jeu à l'équilibre : poids = reach du héros × masse des mains adverses encore possibles. Le combo est tiré uniformément dans la classe. Le tirage est reproductible avec une graine.
3. **Score** : part des réponses notées « meilleure action ».

**Alternatives écartées.**
- *Fréquence strictement non nulle* : sans effet, à cause du bruit de convergence.
- *Nœuds tirés uniformément* : surreprésente des lignes rares, comme les 4-bets après un limp-relance.
- *Score pondéré (1 / 0,5 / 0)* : moins lisible. La perte d'EV totale et moyenne mesure déjà la gravité.

**Conséquences.** Le tirage réaliste produit beaucoup de spots faciles (des folds évidents). Un filtre « exclure les spots triviaux » pourra être ajouté plus tard. Code : `engine/training/`.

## D-018 — Profondeur la plus proche et résumé d'un nœud

- **Date** : 2026-11-28 · **Statut** : Proposée · **Liens** : US1 (scénarios 3 et 4), US2 (scénario 4), FR-021, D-017, issue #30

**Contexte.** US1 demande de proposer « la profondeur disponible la plus proche » quand la profondeur voulue n'est pas calculée, sans dire quoi faire à égalité de distance. FR-021 demande les fréquences globales des actions et la taille de range, sans fixer la pondération des mains. Le plan (§ 4) ne prévoyait pas de route pour la recherche de profondeur.

**Décision.**
1. **Profondeur la plus proche** (`nearest_solution`) : la profondeur d'une solution est son plus petit stack. Parmi les solutions publiables, on prend la plus proche de la profondeur demandée. **À égalité, la plus basse l'emporte** (14bb demandé, 13 et 15 disponibles → 13bb). Si plusieurs solutions ont la même profondeur, la plus récente l'emporte. Route dédiée : `GET /solutions/nearest?stack=`.
2. **Fréquences globales** : chaque classe h du joueur qui parle pèse `reach(h) × masse adverse(h)`, sa fréquence réelle au nœud dans le jeu à l'équilibre, retrait de cartes compris. C'est la même pondération que le tirage des spots (D-017).
3. **Taille de range** : part des mains distribuées à un joueur qui atteignent le nœud, `Σ masse(h)·reach(h) / Σ masse(h)`, aussi donnée en combos (× 1326).
4. **Nœud terminal** : la route d'un nœud renvoie aussi les terminaux, avec le pot, les mises et l'EV moyenne de chaque joueur, pondérée comme au point 2.

**Alternatives écartées.**
- *Égalité → profondeur la plus haute* : rien ne la justifie davantage. La plus basse a été retenue en revue de plan.
- *Paramètre `?stack=` sur `GET /solutions`* : mélange une liste et une recherche dans la même route.
- *Fréquences pondérées par les seuls combos × reach* : ignore le retrait de cartes par les ranges adverses, ce qui rend le résumé incohérent avec le tirage de l'entraînement.
- *Recherche de profondeur côté front* : c'est une règle du produit, qui relève du moteur (principe IV).

**Conséquences.** Code : `engine/library/views.py`. Explications : `docs/notes/vues-noeud.md`.

## D-019 — Jobs à la demande : format des verrous, cycle de vie et reprise

- **Date** : 2026-11-28 · **Statut** : Proposée · **Liens** : US3, FR-014 à FR-016, FR-018, principe VII, issue #31

**Contexte.** Le plan (§ 4) prévoit que les meilleures réponses tournent en jobs, dans un exécuteur de processus, avec un état persisté dans SQLite. Il ne fixe ni le format des verrous envoyés par le front, ni le sort d'un job interrompu par un arrêt de l'API, ni la forme du résultat. Mesure à 25bb sur les vrais tenseurs : environ 1 s pour charger les tenseurs, 2,5 s pour la première meilleure réponse d'une solution (construction du cache des parts au flop), puis 0,2 s pour les suivantes.

**Décision.**
1. **Verrous** : `{node_id: matrice actions × classes}`, soit le format du moteur (`Locks`). L'ordre des actions et des mains est celui de `GET /solutions/{hash}/nodes/{node_id}`. Les verrous sont validés **à la soumission** (`validate_locks`, réponse 422), pas dans le job. Il faut au moins un verrou.
2. **Cycle de vie** : `pending` → `running` → `done` | `failed`. Le worker écrit lui-même ses transitions dans SQLite. Un résultat terminé survit donc à un arrêt de l'API.
3. **Reprise** : au démarrage, l'API marque `failed` les jobs restés `pending` ou `running` (« interrompu par un redémarrage de l'API »). Ils ne sont pas relancés automatiquement.
4. **Résultat complet dans le job** : totaux, gain par main, et pour chaque nœud du héros, l'équilibre, la meilleure réponse, l'écart de fréquence et l'EV gagnée pour chaque main, plus les limites du calcul (FR-018). Environ 0,5 Mo à 15bb.
5. **Cache local au worker** : chaque process de calcul garde les tenseurs, ainsi que les `TerminalValues` des 4 dernières solutions. C'est un cache de calcul, pas un état de l'API : le perdre ne coûte que du temps.
6. **Tenseurs incohérents** : si l'empreinte des tenseurs de l'API diffère de celle de la solution, le job échoue avec un message explicite (D-016).
7. **Préchauffage** (ajout de l'issue #40, pour SC-005) : au démarrage, l'API lance ses process de calcul, et chacun charge les tenseurs avant son premier job. Si ce chargement échoue, l'erreur est seulement journalisée, pour ne pas casser le pool, et chaque job signale lui-même les tenseurs manquants. Mesure à 25bb, premier calcul après un démarrage : 4,96 s sans préchauffage, 2,86 s avec (calcul lancé 10 s après le démarrage), 4,4 s si on le lance pendant le préchauffage. Il reste à payer, une fois par solution, la construction des valeurs terminales (environ 2,5 s).

**Alternatives écartées.**
- *Verrous indexés par notation de main (`{"AKs": [...]}`)* : plus lisibles, mais il faut une règle pour les mains absentes. Le front fait la conversion.
- *Relance automatique des jobs interrompus* : on risque de relancer en boucle un job qui fait tomber le worker, et ce n'est pas utile en mono-utilisateur.
- *Résumé dans le job et détail par route de nœud* : plus d'appels et plus de code pour un gain de taille sans enjeu dans le MVP.
- *Threads au lieu de processus* : le calcul garde le GIL dans ses boucles Python et ralentirait toutes les requêtes.

**Conséquences.** Code : `api/jobs.py`, `api/worker.py`, `api/routes/jobs.py`. Configuration : `PREFLOP_JOBS` (base des jobs, défaut `data/jobs.sqlite3`), `PREFLOP_EQUITY` (défaut `data/equity`), `PREFLOP_JOB_WORKERS` (défaut 1, environ 120 Mo de tenseurs par process). En multi-utilisateurs, le pool de processus sera remplacé par une file de tâches, sans changer les routes ni `JobStore`.

## D-020 — Stratégies de vilain enregistrées : format et règle de réutilisation

- **Date** : 2026-11-28 · **Statut** : Proposée · **Liens** : US3 (scénario 5), FR-017, D-019, issue #32

**Contexte.** US3 demande de réutiliser une stratégie de vilain enregistrée « sur d'autres spots et d'autres profondeurs ». Or les actions disponibles changent d'une tranche à l'autre. À l'ouverture du BTN : F, C, A de 3 à 8bb ; F, C, R2.0, A de 10 à 15bb ; F, C, R2.0, R2.5, A de 20 à 25bb. Une matrice actions × 169 propre à un nœud ne se transpose donc pas d'elle-même.

**Décision.**
1. **Une stratégie enregistrée couvre un seul nœud**, comme le « verrouillage » du glossaire. Elle contient :
   - un nom unique (sans tenir compte de la casse) et une description ;
   - le vilain pour lequel elle a été construite ;
   - ses actions **par libellé** (`F`, `C`, `R2.0`, `A`…) ;
   - la fréquence de chaque action pour les 169 classes, dans l'ordre du moteur ;
   - en option, son origine (empreinte et nœud).
2. **Réutilisation par libellés exacts** : une stratégie s'applique à tout nœud de décision qui a exactement les mêmes actions, dans n'importe quel ordre (`lock_from_saved`). Ailleurs, elle est refusée avec un message qui liste les deux jeux d'actions. Le vilain enregistré n'est qu'une indication : on peut par exemple appliquer une range d'ouverture du BTN à la SB si ses actions sont identiques.
3. **Validation dans le moteur** (`validate_saved`, `check_strategy`) : chaque main doit recevoir des fréquences finies, positives et de somme 1. Les mains fautives sont nommées, pour que l'éditeur puisse les signaler (cas limite de la spec). `validate_locks` utilise le même contrôle.

**Alternatives écartées.**
- *Correspondance par type d'action* (fold, limp, relance, all-in) : plus portable, mais il faut inventer une règle quand le nombre de relances diffère (que deviennent R2.0 et R2.5 à 5bb ?). C'est une décision de modèle discutable. On pourra l'ajouter plus tard si l'usage le demande.
- *Une stratégie couvrant plusieurs nœuds* : rarement réutilisable telle quelle d'une profondeur à l'autre.

**Conséquences.** Code : `engine/best_response/saved.py`, `api/villain_strategies.py`, `api/routes/villain_strategies.py`. Configuration : `PREFLOP_VILLAINS` (défaut `data/villain_strategies.sqlite3`). Le front (#39, #40) applique une stratégie enregistrée à un nœud via `lock_from_saved`, exposé par l'API au besoin.

## D-021 — Sessions d'entraînement : tirage à la création, persistance et routes

- **Date** : 2026-11-28 · **Statut** : Proposée · **Liens** : US4, FR-025, SC-008, D-008, D-017, principe VII, issue #34

**Contexte.** Le plan (§ 4) prévoit une route `/training/sessions` sans en fixer la forme. SC-008 demande moins de 300 ms entre deux spots. Mesure sur la vraie bibliothèque (23 solutions) : charger toutes les solutions prend 0,66 s et tirer 20 spots 24 ms. Recharger les solutions à chaque spot dépasserait donc le budget.

**Décision.**
1. **Tirage complet à la création** : `POST /training/sessions` charge les solutions publiables dont la profondeur passe le filtre de stacks, puis tire tous les spots d'un coup avec `draw_spots`. Servir un spot ou une réponse n'est ensuite qu'une lecture SQLite. La graine est enregistrée : tirée au hasard si elle est absente, puis renvoyée, ce qui permet de rejouer une session.
2. **Persistance dans SQLite**, comme les jobs (D-019) et les stratégies de vilain (D-020). Chaque spot est stocké avec son corrigé (stratégie et EV par action de la main), avec les indices des actions choisies. La note est recalculée par `grade` à la lecture. L'API ne garde aucun état et une session survit à un redémarrage.
3. **Routes** : création (filtres, `count` de 1 à 100, 20 par défaut, `seed`) ; état ; `GET …/spot` pour le spot courant, **sans le corrigé** ; `POST …/answers` avec le **libellé** de l'action (`R2.0`), qui renvoie la stratégie d'équilibre, l'EV par action, la perte d'EV, la note et la meilleure action ; `GET …/summary` pour le bilan des réponses déjà données, dont chaque erreur porte l'empreinte et le nœud pour l'ouvrir dans la vue stratégie. 409 sur une session terminée, 422 sur un libellé inconnu ou des filtres sans spot.
4. **Seuils de notation non exposés** : on garde les valeurs par défaut de D-008 et D-017.

**Alternatives écartées.**
- *Sessions en mémoire dans l'app* : plus simple, mais perdues au redémarrage et contraires au principe VII.
- *Tirage paresseux à chaque spot* : il faudrait garder les solutions en mémoire, ou les recharger (0,7 s, hors SC-008).
- *Réponse par indice d'action* : moins lisible, et incohérent avec les libellés de D-020.
- *Seuils paramétrables par session* : sans usage tant que le front ne les propose pas ; facile à ajouter plus tard.

**Conséquences.** Code : `api/training.py`, `api/routes/training.py`. Configuration : `PREFLOP_TRAINING` (défaut `data/training.sqlite3`). Mesure sur la vraie bibliothèque : création en 0,14 s pour 20 spots de la SB entre 10 et 15bb, puis 22 ms au pire pour un aller-retour « spot + réponse ».

## D-022 — Outillage du front

- **Date** : 2026-11-28 · **Statut** : Proposée · **Liens** : plan § 5 et § 8, issue #35

**Contexte.** Le plan fixe la pile du front (React, TypeScript, Vite, Tailwind, React Router, TanStack Query, Vitest, `openapi-typescript`) mais pas le lint, le gestionnaire de paquets, ni la façon de fournir le schéma OpenAPI au générateur de types.

**Décision.**
1. **npm**, fourni avec Node : `package-lock.json` commité, `npm ci` en CI. Node 26 ou plus.
2. **Biome** pour le lint et le format (préréglage `recommended` et domaine React, donc les règles des hooks). C'est l'équivalent de ruff côté front : un seul paquet, une seule configuration.
3. **Schéma OpenAPI commité** : `uv run python -m api.openapi` écrit `web/openapi.json` sans lancer de serveur, et `npm run gen:api` en tire `web/src/api/schema.d.ts`. Un test pytest vérifie que `openapi.json` est à jour, et la CI du front vérifie `schema.d.ts`. Un changement d'API non répercuté au front casse donc la CI.
4. **Proxy de développement** : Vite relaie `/api` vers l'API (`127.0.0.1:8000`). Le navigateur ne voit qu'une origine, donc l'API n'a pas besoin de CORS.
5. **TypeScript 5.9**, pas 7 : `openapi-typescript` 7 utilise l'API JavaScript du compilateur, absente de TypeScript 7 (réécrit en Go).
6. **Lanceur de Vitest** (`web/scripts/vitest.mjs`) : sous Windows, un dossier courant en `c:\…` (minuscule, comme les terminaux de VS Code) fait charger Vitest deux fois, et tous les tests échouent avec « failed to find the current suite ». Le lanceur passe la lettre de lecteur en majuscule.

**Alternatives écartées.**
- *ESLint + Prettier* : le standard, mais cinq ou six paquets et deux configurations.
- *`tsc` seul comme lint* : ne couvre pas les règles des hooks React.
- *pnpm* : un outil de plus à installer sur chaque poste, sans gain notable pour un seul paquet.
- *Générer les types depuis l'API lancée* (`/openapi.json`) : il faut un serveur en CI, et le résultat dépend de l'état local.
- *CORS dans l'API* : inutile tant que le front passe par le proxy en développement et sera servi sur la même origine en production.

**Conséquences.** Code : `web/`, `api/openapi.py`, job `web` de la CI. Les commandes sont dans `CLAUDE.md`. Smart App Control (Windows 11) bloque Biome et rolldown (le moteur de Vite 8) : la procédure d'installation du poste l'indique.

## D-023 — Classement des mains pour « top X % » dans l'éditeur de range

- **Date** : 2026-11-28 · **Statut** : Proposée · **Liens** : US3 (scénario 1), FR-023, issue #39

**Contexte.** L'éditeur de range propose des raccourcis « top X % ». Il faut donc ordonner les 169 classes de la meilleure à la moins bonne, et décider comment couper quand X % des combos tombe au milieu d'une classe. La spec ne fixe ni l'un ni l'autre, et le moteur n'avait aucun classement.

**Décision.**
1. **Critère : équité tout-à-tapis contre une main aléatoire**, calculée depuis les tenseurs d'équité du moteur : `Σ_{b,c} W·E2[a,b,c] / Σ_{b,c} W[a,b,c]`. La troisième main, morte, est aléatoire elle aussi, donc elle ne change pas l'espérance. À égalité, l'ordre du moteur départage. C'est le classement de PokerStove et d'Equilab : un « top 20 % » donne la range attendue par un joueur.
2. **Coupe exacte** : les classes sont prises entières dans l'ordre du classement, et la dernière est prise en partie pour que la range compte exactement X % des 1326 combos. Exemple : à 10 %, A8s est prise à 65 %.
3. **Pourcentage de toutes les mains distribuées** (1326 combos), pas de la range du vilain au nœud. Au premier passage de parole, c'est la même chose.

**Alternatives écartées.**
- *Équité contre deux mains aléatoires* : plus proche du 3-max, mais ne correspond à aucun outil connu, donc moins prévisible.
- *Classement tiré de l'équilibre* (fréquence d'ouverture ou de push) : il dépend de la profondeur et du profil de réalisation, et un raccourci de saisie doit être stable.
- *Classes entières seulement* : un « top 10 % » qui en contient 9,6 ou 10,5 surprend.

**Conséquences.** Code : `engine/ranges/ranking.py`, route `GET /ranges/top`. Explications : `docs/notes/classement-mains.md`. Validation : sur les vrais tenseurs, AA 85,2 %, KK 82,4 %, 72o 34,6 % et 32o 32,3 % contre une main aléatoire, comme les valeurs publiées.

## D-024 — Verrous en attente d'une meilleure réponse : gardés par le front

- **Date** : 2026-11-28 · **Statut** : Proposée · **Liens** : US3 (scénarios 1 à 3), FR-014, FR-024, D-019, plan § 5, issue #40

**Contexte.** US3 demande de fixer la stratégie d'un vilain « à un ou plusieurs nœuds », et `POST /best-response` accepte plusieurs verrous (D-019). Mais l'éditeur de range (#39) travaille sur un seul nœud, et son état disparaît quand on change de page. Il faut donc garder quelque part les verrous déjà posés en attendant le calcul. Le plan (§ 5) veut que le front n'ait pas d'état caché : le nœud courant est dans l'URL.

**Décision.**
1. **Une liste de verrous par solution, dans le `sessionStorage` du navigateur** (clé `preflop.locks.<empreinte>`). Chaque verrou garde le nœud, le joueur, le fil d'actions, les libellés des actions et la matrice actions × classes, dans l'ordre du nœud. Verrouiller un nœud déjà verrouillé remplace son verrou.
2. **C'est un état de saisie**, comme un formulaire, pas un résultat : le job, lui, est dans l'URL (`/best-response/<job>`) et dans SQLite. Une meilleure réponse se recharge et se partage donc sans dépendre de ce stockage.
3. **Le héros** est choisi parmi les joueurs qui ne sont verrouillés nulle part, puisque le moteur refuse de verrouiller le héros.
4. **L'éditeur rouvre un nœud verrouillé avec sa stratégie verrouillée**, ce qui permet de l'ajuster.

**Alternatives écartées.**
- *Verrous dans l'URL, sous forme de références à des stratégies enregistrées* : aucun état caché, mais il faut enregistrer chaque stratégie avant de pouvoir la verrouiller, même pour un essai.
- *Un seul verrou, lancé depuis l'éditeur* : plus simple, mais on ne couvre pas « plusieurs nœuds ».
- *Verrous en mémoire seulement (contexte React)* : perdus au rechargement de la page.

**Conséquences.** Code : `web/src/bestResponse/locks.ts` et les pages `BestResponsePage`, `BestResponseResultPage`. Les verrous disparaissent quand on ferme l'onglet, et ils ne se partagent pas d'un onglet à l'autre.

## D-025 — Libellés lisibles des actions

- **Date** : 2026-11-28 · **Statut** : Proposée · **Liens** : FR-021, FR-022, FR-023, FR-025, principe IV, D-020, D-021, D-024, issue #90

**Contexte.** L'API envoyait comme libellé d'une action son jeton dans le moteur (`F`, `C`, `X`, `R2.0`, `A`), et l'interface l'affichait tel quel. Ce jeton sert aussi d'identifiant : dans les `node_id` (`R2.0-F-C`), dans les stratégies enregistrées (D-020), dans les réponses d'entraînement (D-021) et dans les verrous (D-024). Il doit donc rester stable. Le bon nom dépend du contexte (un call sans relance est un limp) : c'est une règle de poker, qui relève du moteur (principe IV).

**Décision.**
1. **Un champ `text` à côté de `label`**, calculé par le moteur (`engine.game.labels`). `label`, `child_id` et `node_id` ne changent pas. `text` est présent sur les actions d'un nœud, le fil d'actions, les nœuds du héros et les nœuds verrouillés d'une meilleure réponse, et sur les actions et l'historique d'un spot d'entraînement.
2. **Format** :

   | Jeton | Contexte | Texte |
   |---|---|---|
   | `F` | — | Fold |
   | `X` | BB, aucune relance | Check |
   | `C` | niveau 0 (personne n'a relancé) | Limp, pour le BTN comme pour la SB |
   | `C` | niveau 1 ou plus | Call |
   | `R<x>` | — | Raise x bb |
   | `A` | — | All-in x bb |

   Les montants sont la mise totale du joueur après l'action, avec au plus deux décimales et une virgule française (« Raise 2,5 bb »).
3. **Seul contexte nécessaire : le niveau de relance du nœud.** On peut le recompter le long d'un chemin (`path_texts`), puisque dans l'arbre un all-in est toujours une relance. L'entraînement nomme ainsi ses spots sans recharger la solution (SC-008).

**Alternatives écartées.**
- *« Complete » pour le limp de la SB* : c'est l'usage de certains joueurs, mais il faut une règle de plus pour un gain faible. « Limp » est aussi le vocabulaire de GTO Wizard.
- *Un nom par niveau (« Open », « Iso », « 3-bet », « 4-bet »)* : plus parlant, mais certains cas limites sont discutables, comme l'isolation après un limp. On pourra l'ajouter plus tard.
- *Nommer les actions dans le front* : contraire au principe IV, puisque le nom dépend des règles du jeu.
- *Remplacer `label` par le texte lisible* : casserait les identifiants, les URL et les stratégies enregistrées.

**Conséquences.** Code : `engine/game/labels.py`, `api/actions.py`. Le front affiche `text` et garde `label` pour sa logique (verrous, stratégies enregistrées, réponses d'entraînement).
