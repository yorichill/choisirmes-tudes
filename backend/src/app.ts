import express from 'express';
import cors from 'cors';
import { chatWithAI } from './services/ai.service';
import { matchFormations } from './services/matching.service';
import { sendOTP, verifyOTP, syncToCRM } from './services/lead.service';
import { PrismaClient } from '@prisma/client';
import { encrypt } from './utils/crypto';

const app = express();
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

app.get('/', (req, res) => {
    res.send('API choisirmesetudes.com est en ligne ! Rendez-vous sur /test.html pour tester l\'interface.');
});

// ==========================================
// Moteur IA & Conversationnel
// ==========================================
app.post('/api/chat', async (req, res) => {
    try {
        const { messages, sessionId } = req.body;
        // messages format: [{role: 'user', content: '...'}, {role: 'assistant', content: '...'}]
        
        if (!messages || !Array.isArray(messages)) {
            return res.status(400).json({ error: 'Messages array is required' });
        }

        const aiResponse = await chatWithAI(messages);

        // Check if questionnaire is finished
        if (aiResponse.includes('[FIN_DU_QUESTIONNAIRE]')) {
            const parts = aiResponse.split('[FIN_DU_QUESTIONNAIRE]');
            const messagePart = parts[0].trim();
            const jsonPart = parts[1].trim();

            try {
                const profileData = JSON.parse(jsonPart);
                // On peut stocker l'historique dans la DB
                if (sessionId) {
                    await prisma.conversation.create({
                        data: {
                            sessionId,
                            history: JSON.stringify([...messages, {role: 'assistant', content: messagePart}])
                        }
                    });
                }
                return res.json({ finished: true, message: messagePart, profile: profileData });
            } catch (e) {
                console.error("Erreur parsing JSON IA", e);
            }
        }

        return res.json({ finished: false, message: aiResponse });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erreur serveur interne' });
    }
});

// ==========================================
// Algorithme de Matching
// ==========================================
app.post('/api/match', async (req, res) => {
    try {
        const { profile } = req.body;
        if (!profile) return res.status(400).json({ error: 'Profile is required' });

        const formations = await matchFormations(profile);
        res.json({ formations });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erreur lors du matching' });
    }
});

// ==========================================
// Collecte de coordonnées & SMS OTP
// ==========================================
app.post('/api/leads', async (req, res) => {
    try {
        const { firstName, lastName, email, phone, consent, profileSummary, recommendedFormations } = req.body;
        
        if (!consent) return res.status(400).json({ error: 'Consentement RGPD obligatoire' });

        const encryptedEmail = encrypt(email);
        const encryptedPhone = encrypt(phone);

        const lead = await prisma.lead.create({
            data: {
                firstName,
                lastName,
                email: encryptedEmail,
                phone: encryptedPhone,
                consent,
                profileSummary: JSON.stringify(profileSummary),
                recommendedFormations: JSON.stringify(recommendedFormations)
            }
        });

        // Send OTP
        await sendOTP(phone, lead.id);

        res.json({ success: true, leadId: lead.id, message: 'OTP envoyé' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erreur création lead' });
    }
});

app.post('/api/leads/verify', async (req, res) => {
    try {
        const { leadId, code } = req.body;
        if (!leadId || !code) return res.status(400).json({ error: 'leadId et code obligatoires' });

        const isValid = await verifyOTP(leadId, code);
        if (isValid) {
            // Synchronisation CRM asynchrone (dans les 5 minutes - ici immédiat pour simplifier)
            syncToCRM(leadId).catch(err => console.error("Erreur Sync CRM", err));
            return res.json({ success: true, message: 'Numéro validé. Lead transmis.' });
        } else {
            return res.status(400).json({ success: false, error: 'Code invalide' });
        }
    } catch (error: any) {
        console.error(error);
        res.status(400).json({ success: false, error: error.message || 'Erreur vérification' });
    }
});

export default app;
