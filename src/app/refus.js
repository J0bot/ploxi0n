// @bion refus — ce qu'iOS répond en anglais quand la personne a dit non (« User denied access »), en français et avec le chemin pour changer d'avis | api: estRefus, direRefus
export const estRefus = (e) => /denied|not (authorized|permitted|allowed)|refus|restricted|NotAllowed|permission/i.test(String((e && (e.name + ' ' + e.message)) || e || ''));
/** quoi : « tes photos », « ta position »… ; ou : la ligne de Réglages › ploxi0n ; sinon : la phrase quand ce n'est pas un refus */
export function direRefus(e, quoi, ou, sinon = '') { return estRefus(e) ? 'tu as dit non pour ' + quoi + ' : Réglages › ploxi0n › ' + ou + ', si tu changes d\'avis' : (sinon ? sinon + ' : ' : '') + String((e && e.message) || e || 'pas de réponse'); }
