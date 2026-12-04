
import { useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type Categorie = 'Cours' | 'Transport' | 'Vie';

type Depense = {
  id: number;
  libelle: string;
  montant: number;
  categorie: Categorie;
  validee: boolean;
};

type Filtre = 'Toutes' | 'En attente';

const BUDGET = 200;

const depensesInitiales: Depense[] = [
  { id: 1, libelle: 'Cahier', montant: 35, categorie: 'Cours', validee: true },
  { id: 2, libelle: 'Transport', montant: 20, categorie: 'Transport', validee: false },
  { id: 3, libelle: 'Livre', montant: 120, categorie: 'Cours', validee: true },
  { id: 4, libelle: 'Café', montant: 15, categorie: 'Vie', validee: false },
];

function formaterMontant(montant: number): string {
  return Number.isInteger(montant)
    ? String(montant)
    : montant.toFixed(2).replace(/\.?0+$/, '');
}

export default function App() {
  const [depenses, setDepenses] = useState<Depense[]>(depensesInitiales);

  const [libelle, setLibelle] = useState('');
  const [montantTexte, setMontantTexte] = useState('');
  const [categorie, setCategorie] = useState<Categorie>('Cours');

  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState(false);

  const [filtre, setFiltre] = useState<Filtre>('Toutes');
  const [idEnEdition, setIdEnEdition] = useState<number | null>(null);

  // L'identifiant augmente même après une suppression.
  const prochainId = useRef(5);

  // Statistiques calculées sur toutes les dépenses.
  const total = depenses.reduce((somme, depense) => somme + depense.montant, 0);

  const montantValide = depenses
    .filter(depense => depense.validee)
    .reduce((somme, depense) => somme + depense.montant, 0);

  const montantAttente = depenses
    .filter(depense => !depense.validee)
    .reduce((somme, depense) => somme + depense.montant, 0);

  const budgetRestant = BUDGET - total;

  // Le filtre concerne uniquement les cartes affichées.
  const depensesVisibles =
    filtre === 'Toutes'
      ? depenses
      : depenses.filter(depense => !depense.validee);

  function reinitialiserFormulaire() {
    setLibelle('');
    setMontantTexte('');
    setCategorie('Cours');
    setIdEnEdition(null);
  }

  function afficherErreur(texte: string) {
    setMessage(texte);
    setErreur(true);
  }

  function validerFormulaire() {
    const libellePropre = libelle.trim();

    if (libellePropre.length === 0) {
      afficherErreur('Veuillez saisir un libellé.');
      return;
    }

    const montantPropre = montantTexte.trim();

    if (montantPropre.length === 0) {
      afficherErreur('Veuillez saisir un montant.');
      return;
    }

    // Accepte les décimales avec un point ou une virgule,
    // et limite à deux chiffres après le séparateur.
    const formatValide = /^\d+(?:[.,]\d{1,2})?$/.test(montantPropre);

    if (!formatValide) {
      afficherErreur(
        'Montant invalide : utilisez un nombre positif avec deux décimales maximum (ex. : 12,5).'
      );
      return;
    }

    const montant = Number(montantPropre.replace(',', '.'));

    if (!Number.isFinite(montant) || montant <= 0) {
      afficherErreur('Le montant doit être supérieur à zéro.');
      return;
    }

    if (idEnEdition !== null) {
      // Modification : on conserve le même identifiant.
      setDepenses(avant =>
        avant.map(depense =>
          depense.id === idEnEdition
            ? {
                ...depense,
                libelle: libellePropre,
                montant,
                categorie,
              }
            : depense
        )
      );

      setMessage('Dépense modifiée avec succès.');
    } else {
      // Ajout : nouvelle dépense en attente.
      const nouvelleDepense: Depense = {
        id: prochainId.current,
        libelle: libellePropre,
        montant,
        categorie,
        validee: false,
      };

      prochainId.current += 1;

      setDepenses(avant => [...avant, nouvelleDepense]);
      setMessage('Dépense ajoutée avec succès.');
    }

    setErreur(false);
    reinitialiserFormulaire();
  }

  function commencerModification(depense: Depense) {
    setIdEnEdition(depense.id);
    setLibelle(depense.libelle);
    setMontantTexte(String(depense.montant));
    setCategorie(depense.categorie);
    setMessage('Mode modification : modifiez les champs puis enregistrez.');
    setErreur(false);
  }

  function annulerModification() {
    reinitialiserFormulaire();
    setMessage('Modification annulée.');
    setErreur(false);
  }

  function changerStatut(id: number) {
    setDepenses(avant =>
      avant.map(depense =>
        depense.id === id
          ? { ...depense, validee: !depense.validee }
          : depense
      )
    );

    setMessage('Statut mis à jour.');
    setErreur(false);
  }

  function supprimerDepense(id: number) {
    setDepenses(avant => avant.filter(depense => depense.id !== id));

    // Si on supprime la dépense en cours de modification,
    // on quitte le mode édition et on vide le formulaire.
    if (idEnEdition === id) {
      reinitialiserFormulaire();
    }

    setMessage('Dépense supprimée.');
    setErreur(false);
  }

  function CarteDepense({ item }: { item: Depense }) {
    return (
      <View style={styles.carte}>
        <View style={styles.ligneCarte}>
          <Text style={styles.nomDepense}>{item.libelle}</Text>
          <Text style={styles.montantDepense}>
            {formaterMontant(item.montant)} MAD
          </Text>
        </View>

        <Text style={styles.categorieTexte}>
          Catégorie : {item.categorie}
        </Text>

        <Text
          style={[
            styles.statut,
            item.validee ? styles.statutValide : styles.statutAttente,
          ]}
        >
          {item.validee ? 'Validée' : 'En attente'}
        </Text>

        <View style={styles.actionsCarte}>
          <Pressable
            onPress={() => changerStatut(item.id)}
            style={styles.boutonSecondaire}
          >
            <Text style={styles.texteBoutonSecondaire}>
              {item.validee ? 'Remettre en attente' : 'Valider'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => commencerModification(item)}
            style={styles.boutonSecondaire}
          >
            <Text style={styles.texteBoutonSecondaire}>Modifier</Text>
          </Pressable>

          <Pressable
            onPress={() => supprimerDepense(item.id)}
            style={styles.boutonSupprimer}
          >
            <Text style={styles.texteBoutonSupprimer}>Supprimer</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <FlatList
        data={depensesVisibles}
        keyExtractor={item => String(item.id)}
        renderItem={({ item }) => <CarteDepense item={item} />}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.contenu}
        ListHeaderComponent={
          <View>
            <Text style={styles.titre}>CampusBudget</Text>
            <Text style={styles.sousTitre}>
              Gestion des dépenses du semestre
            </Text>

            <View style={styles.budgetBox}>
              <Text style={styles.budgetTitre}>Budget de départ</Text>
              <Text style={styles.budgetValeur}>200 MAD</Text>
            </View>

            <Text style={styles.titreSection}>
              {idEnEdition !== null ? 'Modifier une dépense' : 'Ajouter une dépense'}
            </Text>

            <Text style={styles.label}>Libellé</Text>
            <TextInput
              style={styles.champ}
              placeholder="Ex. : Photocopies"
              value={libelle}
              onChangeText={setLibelle}
            />

            <Text style={styles.label}>Montant (MAD)</Text>
            <TextInput
              style={styles.champ}
              placeholder="Ex. : 12,5"
              value={montantTexte}
              onChangeText={setMontantTexte}
              keyboardType="decimal-pad"
            />

            <Text style={styles.label}>Catégorie</Text>
            <View style={styles.categories}>
              {(['Cours', 'Transport', 'Vie'] as Categorie[]).map(item => (
                <Pressable
                  key={item}
                  onPress={() => setCategorie(item)}
                  style={[
                    styles.boutonCategorie,
                    categorie === item && styles.categorieSelectionnee,
                  ]}
                >
                  <Text
                    style={[
                      styles.texteCategorie,
                      categorie === item && styles.texteCategorieSelectionnee,
                    ]}
                  >
                    {item}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              onPress={validerFormulaire}
              style={styles.boutonPrincipal}
            >
              <Text style={styles.texteBoutonPrincipal}>
                {idEnEdition !== null ? 'Enregistrer' : 'Ajouter'}
              </Text>
            </Pressable>

            {idEnEdition !== null && (
              <Pressable
                onPress={annulerModification}
                style={styles.boutonAnnuler}
              >
                <Text style={styles.texteAnnuler}>Annuler</Text>
              </Pressable>
            )}

            {message !== '' && (
              <Text
                style={[
                  styles.message,
                  erreur ? styles.messageErreur : styles.messageSucces,
                ]}
              >
                {message}
              </Text>
            )}

            <Text style={styles.titreSection}>Statistiques générales</Text>

            <View style={styles.statistiques}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Dépenses</Text>
                <Text style={styles.statValeur}>{depenses.length}</Text>
              </View>

              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Total</Text>
                <Text style={styles.statValeur}>
                  {formaterMontant(total)} MAD
                </Text>
              </View>

              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Validé</Text>
                <Text style={styles.statValeur}>
                  {formaterMontant(montantValide)} MAD
                </Text>
              </View>

              <View style={styles.statBox}>
                <Text style={styles.statLabel}>En attente</Text>
                <Text style={styles.statValeur}>
                  {formaterMontant(montantAttente)} MAD
                </Text>
              </View>
            </View>

            <View style={styles.resteBox}>
              <Text style={styles.resteTexte}>
                {budgetRestant >= 0
                  ? `Budget restant : ${formaterMontant(budgetRestant)} MAD`
                  : `Budget dépassé de ${formaterMontant(Math.abs(budgetRestant))} MAD`}
              </Text>
            </View>

            <Text style={styles.titreSection}>Liste des dépenses</Text>

            <View style={styles.filtres}>
              {(['Toutes', 'En attente'] as Filtre[]).map(item => (
                <Pressable
                  key={item}
                  onPress={() => setFiltre(item)}
                  style={[
                    styles.boutonFiltre,
                    filtre === item && styles.filtreSelectionne,
                  ]}
                >
                  <Text
                    style={[
                      styles.texteFiltre,
                      filtre === item && styles.texteFiltreSelectionne,
                    ]}
                  >
                    {item}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.listeVide}>
            {depenses.length === 0
              ? 'Aucune dépense pour le moment.'
              : 'Aucune dépense en attente.'}
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#F3F6FB',
    paddingTop: 45,
  },
  contenu: {
    paddingHorizontal: 16,
    paddingBottom: 35,
  },
  titre: {
    fontSize: 28,
    fontWeight: '800',
    color: '#173B70',
  },
  sousTitre: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
    marginBottom: 16,
  },
  budgetBox: {
    backgroundColor: '#173B70',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  budgetTitre: {
    color: '#DCE8F8',
    fontSize: 14,
  },
  budgetValeur: {
    color: 'white',
    fontSize: 24,
    fontWeight: '800',
    marginTop: 4,
  },
  titreSection: {
    fontSize: 19,
    fontWeight: '800',
    color: '#173B70',
    marginTop: 12,
    marginBottom: 12,
  },
  label: {
    color: '#334155',
    fontWeight: '700',
    marginBottom: 6,
  },
  champ: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 16,
    marginBottom: 12,
    color: '#172554',
  },
  categories: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  boutonCategorie: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#B8C7DB',
    backgroundColor: 'white',
  },
  categorieSelectionnee: {
    backgroundColor: '#173B70',
    borderColor: '#173B70',
  },
  texteCategorie: {
    color: '#173B70',
    fontWeight: '700',
  },
  texteCategorieSelectionnee: {
    color: 'white',
  },
  boutonPrincipal: {
    backgroundColor: '#176B4D',
    paddingVertical: 13,
    alignItems: 'center',
    borderRadius: 9,
  },
  texteBoutonPrincipal: {
    color: 'white',
    fontWeight: '800',
    fontSize: 16,
  },
  boutonAnnuler: {
    marginTop: 8,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 9,
    backgroundColor: '#E2E8F0',
  },
  texteAnnuler: {
    color: '#334155',
    fontWeight: '700',
  },
  message: {
    marginTop: 10,
    padding: 10,
    borderRadius: 8,
    overflow: 'hidden',
    fontSize: 13,
  },
  messageErreur: {
    backgroundColor: '#FEE2E2',
    color: '#991B1B',
  },
  messageSucces: {
    backgroundColor: '#DCFCE7',
    color: '#166534',
  },
  statistiques: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  statBox: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statLabel: {
    color: '#64748B',
    fontSize: 13,
  },
  statValeur: {
    color: '#173B70',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 5,
  },
  resteBox: {
    backgroundColor: '#E0F2FE',
    padding: 13,
    borderRadius: 9,
    marginTop: 10,
  },
  resteTexte: {
    color: '#075985',
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  filtres: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 12,
  },
  boutonFiltre: {
    paddingHorizontal: 17,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: '#E2E8F0',
  },
  filtreSelectionne: {
    backgroundColor: '#173B70',
  },
  texteFiltre: {
    color: '#334155',
    fontWeight: '700',
  },
  texteFiltreSelectionne: {
    color: 'white',
  },
  carte: {
    backgroundColor: 'white',
    padding: 14,
    borderRadius: 11,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  ligneCarte: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  nomDepense: {
    fontSize: 17,
    fontWeight: '800',
    color: '#173B70',
  },
  montantDepense: {
    fontSize: 16,
    fontWeight: '800',
    color: '#176B4D',
  },
  categorieTexte: {
    color: '#64748B',
    marginTop: 6,
  },
  statut: {
    fontWeight: '700',
    marginTop: 7,
    marginBottom: 11,
  },
  statutValide: {
    color: '#15803D',
  },
  statutAttente: {
    color: '#B45309',
  },
  actionsCarte: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  boutonSecondaire: {
    backgroundColor: '#E8F0FC',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 7,
  },
  texteBoutonSecondaire: {
    color: '#173B70',
    fontWeight: '700',
    fontSize: 12,
  },
  boutonSupprimer: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 7,
  },
  texteBoutonSupprimer: {
    color: '#B91C1C',
    fontWeight: '700',
    fontSize: 12,
  },
  listeVide: {
    textAlign: 'center',
    color: '#64748B',
    paddingVertical: 25,
    fontSize: 14,
  },
});
