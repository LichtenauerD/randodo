# Faut-il une analyse d'impact (AIPD) pour Randodo ?

Analyse du 30 décembre 2026, version 3.0.1. Conclusion : **non requise aujourd'hui**, à refaire si l'un des points ci-dessous change.

## Ce que dit la règle
- Article 35 du RGPD : une AIPD est obligatoire quand un traitement est « susceptible d'engendrer un risque élevé ».
- La CNIL publie une liste de 14 types de traitements pour lesquels elle est requise (https://www.cnil.fr/sites/default/files/atoms/files/liste-traitements-aipd-requise.pdf, consultée le 30/12/2026) et rappelle les critères européens (lignes directrices du CEPD) : en pratique, une AIPD est attendue dès que deux critères sont réunis.

## La liste de la CNIL
| Type de la liste | Randodo |
|---|---|
| n° 14 : données de localisation **à large échelle** (dont applis mobiles qui collectent la géolocalisation) | La position GPS reste sur le téléphone. Le serveur ne reçoit que le lieu d'une sortie partagée, choisi par l'utilisateur après coup. Seul envoi lié à la position : le point de départ d'un calcul de temps de route, arrondi à environ 3 km², vers un service tiers. Quelques dizaines d'utilisateurs : pas de large échelle. **Non concerné.** |
| n° 8 : profilage pouvant exclure d'un service (ex. détection de comportements interdits sur un réseau social) | Exclusion décidée à la main par l'éditeur après signalement ; aucun score, aucune analyse automatique des comportements. **Non concerné.** |
| Les 12 autres (santé, génétique, RH, salariés, alertes professionnelles, logement social, biométrie, etc.) | Sans rapport. |

## Les critères européens
| Critère | Randodo |
|---|---|
| Évaluation ou notation | Non (grade calculé sur les lieux cochés, montré seulement à l'utilisateur et à ses cordées, sans effet sur ses droits) |
| Décision automatique avec effet juridique | Non (masquage provisoire après signalement, toujours revu) |
| Surveillance systématique | Non |
| Données sensibles ou très personnelles | Non collectées (la position reste sur le téléphone) |
| Large échelle | Non |
| Croisement de données | Non |
| Personnes vulnérables | En partie : des 15-17 ans peuvent créer un profil. Réduit par : pas de données sensibles, pas de messagerie privée entre inconnus, cordées sur invitation, photos d'enfants interdites, signalement et masquage |
| Technologie innovante | Non |
| Traitement qui empêche d'exercer un droit ou d'accéder à un service | Non |

Un seul critère, partiel, sur neuf : **pas d'AIPD obligatoire**.

## À refaire si
- la communauté dépasse quelques milliers de membres, ou l'espace public devient l'activité principale ;
- l'appli enregistre un jour des traces de position côté serveur (suivi en direct, partage de position) ;
- une messagerie entre membres apparaît, ou l'âge minimum baisse ;
- une analyse automatique des contenus ou des comportements est ajoutée.
