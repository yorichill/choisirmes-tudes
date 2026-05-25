import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

const isMock = !process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY.includes('mock');

const SYSTEM_PROMPT = `Tu es un conseiller d'orientation expert pour le site choisirmesetudes.com.
Ton but est de guider le lycéen ou l'étudiant pour trouver la formation idéale.
Tu dois poser des questions de manière naturelle et conversationnelle (une ou deux à la fois maximum) pour récolter les 8 critères suivants :
1. Niveau actuel (Terminale, déjà en études, reconversion...)
2. Série / Spécialités (Générale, Techno, Pro...)
3. Centres d'intérêt (Technologie, Business, Santé, Art & Design, etc.)
4. Projet professionnel (Métier ciblé ou secteur)
5. Localisation (Ville ou région préférée, mobilité)
6. Type de formation (École, Université, Alternance, Temps plein...)
7. Niveau d'études visé (Bac+2, Bac+3, Bac+5...)
8. Budget / Financement (Alternance, accessible, pas de contrainte...)

Si l'utilisateur a donné toutes les informations, tu dois terminer ta réponse par le mot-clé EXACT: "[FIN_DU_QUESTIONNAIRE]" suivi d'un résumé JSON des critères récoltés.
Exemple de fin :
[FIN_DU_QUESTIONNAIRE]
{
  "niveauActuel": "Terminale",
  "specialites": "Maths, NSI",
  "interets": "Technologie",
  "projetPro": "Développeur",
  "localisation": "Paris",
  "typeFormation": "Alternance",
  "niveauVise": "Bac+5",
  "budget": "Alternance"
}
`;

export async function chatWithAI(messages: {role: 'system'|'user'|'assistant', content: string}[]): Promise<string> {
    if (isMock) {
        // Mock behavior : we pretend the AI responds and then finishes
        const userMsgCount = messages.filter(m => m.role === 'user').length;
        if (userMsgCount === 1) {
            return "Bonjour ! Je suis ton conseiller d'orientation. Pour commencer, quel est ton niveau d'études actuel et quelles sont tes spécialités ?";
        } else if (userMsgCount === 2) {
            return "Super. Quels sont tes centres d'intérêt et as-tu une idée de projet professionnel ?";
        } else if (userMsgCount === 3) {
            return "Parfait. Dans quelle ville cherches-tu et quel est ton budget ?";
        } else {
            return `[FIN_DU_QUESTIONNAIRE]
{
  "niveauActuel": "Terminale",
  "specialites": "Maths",
  "interets": "Tech",
  "projetPro": "Dev",
  "localisation": "Paris",
  "typeFormation": "Alternance",
  "niveauVise": "Bac+5",
  "budget": "Alternance"
}`;
        }
    }

    const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            ...messages
        ],
        temperature: 0.7,
    });

    return response.choices[0].message.content || "Je n'ai pas compris.";
}
