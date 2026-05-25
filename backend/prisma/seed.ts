import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log("Seeding database with official group formations...");

    await prisma.formation.deleteMany();

    const formations = [
        {
            name: "Bachelor Commerce et Vente",
            schoolName: "Business School Group",
            city: "Paris",
            exitLevel: "Bac+3",
            domain: "Commerce, Business, Vente",
            mode: "Alternance",
            duration: "3 ans",
            prerequisites: "Bac général ou STMG",
            tuitionFee: "Gratuit en alternance",
            careerOptions: "Commercial, Chef de projet, Manager",
            url: "https://choisirmesetudes.com/commerce",
            isGroup: true
        },
        {
            name: "Bachelor Marketing Digital",
            schoolName: "Business School Group",
            city: "Lyon",
            exitLevel: "Bac+3",
            domain: "Marketing, Digital, Communication",
            mode: "Les deux",
            duration: "3 ans",
            prerequisites: "Bac",
            tuitionFee: "6500€/an ou gratuit en alternance",
            careerOptions: "Community Manager, Webmarketer",
            url: "https://choisirmesetudes.com/marketing",
            isGroup: true
        },
        {
            name: "Mastère Développement Informatique",
            schoolName: "Tech Institute",
            city: "Bordeaux",
            exitLevel: "Bac+5",
            domain: "Technologie, Informatique, Dev",
            mode: "Alternance",
            duration: "2 ans",
            prerequisites: "Bac+3 Validé",
            tuitionFee: "Gratuit en alternance",
            careerOptions: "Développeur Full-Stack, Lead Tech",
            url: "https://choisirmesetudes.com/informatique",
            isGroup: true
        },
        {
            name: "Bachelor Design Graphique",
            schoolName: "Art & Design Academy",
            city: "Paris",
            exitLevel: "Bac+3",
            domain: "Art, Design, Création",
            mode: "Temps plein",
            duration: "3 ans",
            prerequisites: "Bac, MANAA ou Prépa",
            tuitionFee: "7000€/an",
            careerOptions: "Designer Graphique, Directeur Artistique",
            url: "https://choisirmesetudes.com/design",
            isGroup: true
        },
        {
            name: "BTS Diététique",
            schoolName: "Santé École",
            city: "Lyon",
            exitLevel: "Bac+2",
            domain: "Santé, Bien-être, Diététique",
            mode: "Temps plein",
            duration: "2 ans",
            prerequisites: "Bac (S de préférence)",
            tuitionFee: "5500€/an",
            careerOptions: "Diététicien",
            url: "https://choisirmesetudes.com/sante",
            isGroup: true
        }
    ];

    for (const f of formations) {
        await prisma.formation.create({ data: f });
    }

    console.log("Seeding finished.");
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    throw e;
  });
