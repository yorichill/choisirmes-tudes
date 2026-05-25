import { PrismaClient } from '@prisma/client';
import twilio from 'twilio';
import { encrypt } from '../utils/crypto';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

const isTwilioMock = !process.env.TWILIO_ACCOUNT_SID || process.env.TWILIO_ACCOUNT_SID.includes('mock');

const twilioClient = isTwilioMock ? null : twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
);

export async function sendOTP(phone: string, leadId: string) {
    const code = Math.floor(1000 + Math.random() * 9000).toString(); // 4 digits code
    const encryptedPhone = encrypt(phone);
    
    // Save to DB
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 10); // 10 minutes valid
    
    await prisma.oTP.create({
        data: {
            phone: encryptedPhone,
            code,
            leadId,
            expiresAt
        }
    });

    if (isTwilioMock) {
        console.log(`[MOCK TWILIO] Sending OTP ${code} to phone ${phone}`);
        return true;
    }

    try {
        await twilioClient!.messages.create({
            body: `Ton code de vérification choisirmesetudes.com est : ${code}`,
            from: process.env.TWILIO_PHONE_NUMBER,
            to: phone
        });
        return true;
    } catch (err) {
        console.error('Erreur Twilio', err);
        return false;
    }
}

export async function verifyOTP(leadId: string, code: string) {
    const otpRecord = await prisma.oTP.findFirst({
        where: { leadId },
        orderBy: { createdAt: 'desc' }
    });

    if (!otpRecord) throw new Error("Aucun OTP trouvé");
    if (new Date() > otpRecord.expiresAt) throw new Error("Code expiré");
    if (otpRecord.attempts >= 3) throw new Error("Trop de tentatives");

    if (otpRecord.code === code) {
        // Validation OK
        await prisma.lead.update({
            where: { id: leadId },
            data: { status: 'VALIDATED' }
        });
        return true;
    } else {
        await prisma.oTP.update({
            where: { id: otpRecord.id },
            data: { attempts: otpRecord.attempts + 1 }
        });
        return false;
    }
}

export async function syncToCRM(leadId: string) {
    const lead = await prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead || lead.status !== 'VALIDATED') return;

    console.log(`[MOCK WEBHOOK] Synchronisation du lead ${leadId} vers HubSpot/Salesforce`);
    // Ici on ferait un fetch POST vers le webhook du CRM
    
    await prisma.lead.update({
        where: { id: leadId },
        data: { status: 'TRANSMITTED' }
    });
}
