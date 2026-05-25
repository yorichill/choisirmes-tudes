import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function matchFormations(profileData: any) {
    // profileData contains parsed JSON from AI : niveauActuel, specialites, interets, projetPro, localisation, typeFormation, niveauVise, budget
    
    // Pour simplifier et répondre au cahier des charges :
    // On récupère toutes les formations
    const allFormations = await prisma.formation.findMany();
    
    // Si la BDD est vide, on retourne un mock
    if (allFormations.length === 0) {
        return [
            { id: 'mock1', name: 'Bachelor Marketing Digital', schoolName: 'Business School Paris', city: 'Paris', isGroup: true, score: 95 },
            { id: 'mock2', name: 'BTS Informatique', schoolName: 'Tech Institute', city: 'Lyon', isGroup: false, score: 80 }
        ];
    }

    const scoredFormations = allFormations.map(formation => {
        let score = 50; // Score de base

        // Matching de ville
        if (profileData.localisation && formation.city.toLowerCase().includes(profileData.localisation.toLowerCase())) {
            score += 20;
        }

        // Matching de niveau de sortie
        if (profileData.niveauVise && formation.exitLevel.toLowerCase().includes(profileData.niveauVise.toLowerCase())) {
            score += 15;
        }

        // Matching d'intérêt/domaine
        if (profileData.interets && formation.domain.toLowerCase().includes(profileData.interets.toLowerCase())) {
            score += 15;
        }

        return {
            ...formation,
            score
        };
    });

    // Tri : priorité absolue aux écoles du groupe, puis tri par score décroissant
    scoredFormations.sort((a, b) => {
        if (a.isGroup && !b.isGroup) return -1;
        if (!a.isGroup && b.isGroup) return 1;
        return b.score - a.score;
    });

    return scoredFormations.slice(0, 5); // Retourne les 5 meilleures
}
