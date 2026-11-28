# Classement des mains et raccourcis « top X % »

Note liée à FR-023 et D-023 (issue #39). Code : `engine/ranges/ranking.py`, exposé par `GET /ranges/top`.

## 1. Pourquoi un classement

« Le BTN ouvre top 30 % » suppose qu'on sache quelles mains sont les 30 % meilleures. Aucun ordre n'est vrai dans toutes les situations : face à un tapis, les as faibles valent plus que les suited connectors ; dans un pot multiway joué au flop, c'est souvent l'inverse. L'éditeur a seulement besoin d'un **raccourci de saisie** stable, que l'on corrige ensuite main par main. On prend le standard des outils d'équité.

## 2. Équité contre une main aléatoire

L'équité de la classe a contre une main aléatoire est la part du pot qu'elle gagne en moyenne, tout-à-tapis avant le flop, contre une main tirée au hasard parmi les cartes restantes.

Les tenseurs du moteur décrivent des triplets de mains (a, b, c) : `W[a,b,c]` compte les distributions possibles (retrait de cartes compris), `E2[a,b,c]` donne la part de a contre b quand c est morte. Donc :

  équité(a) = Σ_{b,c} W[a,b,c] · E2[a,b,c] / Σ_{b,c} W[a,b,c]

La main morte c est elle aussi tirée au hasard : en moyenne, elle ne change rien à la part de a contre b. C'est donc exactement l'équité contre une main aléatoire.

**Exemple calculé à la main** (test `test_equity_against_a_random_hand_by_hand`) : trois classes de forces 3, 1 et 2, où a bat b avec la probabilité s_a / (s_a + s_b), et chaque adversaire est également probable. Pour la classe de force 3 :

  (3/6 + 3/4 + 3/5) / 3 = 1,85 / 3 ≈ 0,617

**Valeurs réelles** (tenseurs du moteur, références PokerStove et Equilab) :

| Main | Équité | Rang |
|---|---|---|
| AA | 85,2 % | 1 |
| KK | 82,4 % | 2 |
| AKs | 67,0 % | 8 |
| AKo | 65,3 % | 12 |
| T9s | 54,0 % | 64 |
| 22 | 50,3 % | 87 |
| 72o | 34,6 % | 165 |
| 32o | 32,3 % | 169 |

Le classement ne vaut que contre une main au hasard. Par exemple, 22 (50,3 %, rang 87) passe derrière T9s (54,0 %, rang 64), et T9s est même légèrement favorite en tête-à-tête contre 22 (environ 54 % contre 46 %, d'après les mêmes tenseurs). Contre une range serrée, l'ordre peut changer : c'est pour cela que « top X % » n'est qu'un point de départ.

## 3. Couper à exactement X %

Le pourcentage porte sur les **1326 combos**, pas sur les 169 classes : une paire compte 6 combos, une suited 4, une offsuit 12. On prend les classes entières dans l'ordre jusqu'à ce que la suivante dépasse, puis cette dernière en partie.

**Exemple réel, top 10 %** (132,6 combos) : AA KK QQ JJ TT 99 88 AKs 77 AQs AJs AKo ATs AQo AJo KQs 66 A9s ATo KJs, puis A8s à 65 % (2,6 combos sur 4).

Le résultat est emboîté : top 10 % est inclus dans top 20 %. L'éditeur peut donc passer d'un pourcentage à l'autre sans sauts.
