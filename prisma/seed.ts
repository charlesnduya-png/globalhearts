import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_USERS = [
  {
    email: "demo@globalhearts.com",
    password: "password123",
    profile: {
      name: "Alex",
      age: 28,
      gender: "Man",
      lookingFor: "Everyone",
      bio: "Software engineer who loves travel and trying new cuisines. Looking for someone to explore the world with.",
      city: "San Francisco",
      country: "United States",
      countryCode: "US",
      latitude: 37.77,
      longitude: -122.42,
      photoUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=500&fit=crop",
      interests: ["Travel", "Technology", "Cooking", "Coffee", "Hiking"],
      languages: ["English", "Spanish"],
    },
  },
  {
    email: "yuki@example.com",
    password: "password123",
    profile: {
      name: "Yuki",
      age: 26,
      gender: "Woman",
      lookingFor: "Men",
      bio: "Tokyo-based photographer. I capture moments and believe the best stories are lived, not just told.",
      city: "Tokyo",
      country: "Japan",
      countryCode: "JP",
      latitude: 35.68,
      longitude: 139.69,
      photoUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=500&fit=crop",
      interests: ["Photography", "Art", "Travel", "Coffee", "Movies"],
      languages: ["Japanese", "English"],
    },
  },
  {
    email: "sophie@example.com",
    password: "password123",
    profile: {
      name: "Sophie",
      age: 29,
      gender: "Woman",
      lookingFor: "Men",
      bio: "Parisian art curator with a passion for wine, jazz, and long walks along the Seine.",
      city: "Paris",
      country: "France",
      countryCode: "FR",
      latitude: 48.85,
      longitude: 2.35,
      photoUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=500&fit=crop",
      interests: ["Art", "Wine", "Music", "Fashion", "Reading"],
      languages: ["French", "English", "Spanish"],
    },
  },
  {
    email: "marco@example.com",
    password: "password123",
    profile: {
      name: "Marco",
      age: 31,
      gender: "Man",
      lookingFor: "Women",
      bio: "Chef from Rome. Life is too short for bad food and boring conversations.",
      city: "Rome",
      country: "Italy",
      countryCode: "IT",
      latitude: 41.9,
      longitude: 12.5,
      photoUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=500&fit=crop",
      interests: ["Cooking", "Foodie", "Travel", "Wine", "Fitness"],
      languages: ["Italian", "English"],
    },
  },
  {
    email: "amara@example.com",
    password: "password123",
    profile: {
      name: "Amara",
      age: 27,
      gender: "Woman",
      lookingFor: "Men",
      bio: "Nigerian entrepreneur building tech for good. Dance like nobody's watching.",
      city: "Lagos",
      country: "Nigeria",
      countryCode: "NG",
      latitude: 6.52,
      longitude: 3.38,
      photoUrl: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=400&h=500&fit=crop",
      interests: ["Technology", "Dancing", "Volunteering", "Travel", "Music"],
      languages: ["English", "Swahili"],
    },
  },
  {
    email: "lucas@example.com",
    password: "password123",
    profile: {
      name: "Lucas",
      age: 30,
      gender: "Man",
      lookingFor: "Women",
      bio: "Beach lover from Rio. Surfing, samba, and sunset chasers welcome.",
      city: "Rio de Janeiro",
      country: "Brazil",
      countryCode: "BR",
      latitude: -22.91,
      longitude: -43.17,
      photoUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&h=500&fit=crop",
      interests: ["Beach", "Sports", "Music", "Dancing", "Fitness"],
      languages: ["Portuguese", "English", "Spanish"],
    },
  },
  {
    email: "priya@example.com",
    password: "password123",
    profile: {
      name: "Priya",
      age: 25,
      gender: "Woman",
      lookingFor: "Men",
      bio: "Yoga instructor and bookworm from Mumbai. Seeking deep connections and good chai.",
      city: "Mumbai",
      country: "India",
      countryCode: "IN",
      latitude: 19.08,
      longitude: 72.88,
      photoUrl: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=400&h=500&fit=crop",
      interests: ["Yoga", "Reading", "Meditation", "Cooking", "Movies"],
      languages: ["Hindi", "English"],
    },
  },
  {
    email: "emma@example.com",
    password: "password123",
    profile: {
      name: "Emma",
      age: 28,
      gender: "Woman",
      lookingFor: "Everyone",
      bio: "Melbourne nurse who hikes on weekends and binge-watches sci-fi on rainy days.",
      city: "Melbourne",
      country: "Australia",
      countryCode: "AU",
      latitude: -37.81,
      longitude: 144.96,
      photoUrl: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&h=500&fit=crop",
      interests: ["Hiking", "Movies", "Fitness", "Pets", "Coffee"],
      languages: ["English"],
    },
  },
  {
    email: "chen@example.com",
    password: "password123",
    profile: {
      name: "Chen",
      age: 32,
      gender: "Man",
      lookingFor: "Women",
      bio: "Architect in Shanghai. I design spaces and collect stories from every city I visit.",
      city: "Shanghai",
      country: "China",
      countryCode: "CN",
      latitude: 31.23,
      longitude: 121.47,
      photoUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=500&fit=crop",
      interests: ["Art", "Travel", "Photography", "Coffee", "Technology"],
      languages: ["Chinese", "English"],
    },
  },
  {
    email: "isabella@example.com",
    password: "password123",
    profile: {
      name: "Isabella",
      age: 26,
      gender: "Woman",
      lookingFor: "Men",
      bio: "Colombian coffee enthusiast and salsa dancer. Life's a fiesta — join me!",
      city: "Bogotá",
      country: "Colombia",
      countryCode: "CO",
      latitude: 4.71,
      longitude: -74.07,
      photoUrl: "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=400&h=500&fit=crop",
      interests: ["Dancing", "Coffee", "Travel", "Music", "Nightlife"],
      languages: ["Spanish", "English", "Portuguese"],
    },
  },
  {
    email: "james@example.com",
    password: "password123",
    profile: {
      name: "James",
      age: 33,
      gender: "Man",
      lookingFor: "Women",
      bio: "London lawyer by day, amateur guitarist by night. Looking for my duet partner.",
      city: "London",
      country: "United Kingdom",
      countryCode: "GB",
      latitude: 51.51,
      longitude: -0.13,
      photoUrl: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&h=500&fit=crop",
      interests: ["Music", "Reading", "Wine", "Travel", "Movies"],
      languages: ["English", "French"],
    },
  },
  {
    email: "fatima@example.com",
    password: "password123",
    profile: {
      name: "Fatima",
      age: 27,
      gender: "Woman",
      lookingFor: "Men",
      bio: "Dubai marketing director. Fashion, fine dining, and meaningful conversations.",
      city: "Dubai",
      country: "UAE",
      countryCode: "AE",
      latitude: 25.2,
      longitude: 55.27,
      photoUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&h=500&fit=crop",
      interests: ["Fashion", "Foodie", "Travel", "Art", "Fitness"],
      languages: ["Arabic", "English", "French"],
    },
  },
];

const DEMO_POSTS = [
  {
    authorEmail: "yuki@example.com",
    content: "Golden hour in Shibuya today 🌅 Nothing beats Tokyo sunsets. Who else is out shooting tonight?",
    imageUrl: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800&h=450&fit=crop",
  },
  {
    authorEmail: "sophie@example.com",
    content: "Found the most incredible little gallery in Le Marais today. Art truly connects us across borders. 🎨",
    imageUrl: "https://images.unsplash.com/photo-1502602898657-3b917797cb49?w=800&h=450&fit=crop",
  },
  {
    authorEmail: "marco@example.com",
    content: "Sunday pasta from scratch. Nonna's recipe never fails. What's everyone cooking this weekend? 🍝",
    imageUrl: null,
  },
  {
    authorEmail: "amara@example.com",
    content: "Just launched our community tech hub in Lagos! So proud of what we're building together. Africa's future is bright 💡",
    imageUrl: "https://images.unsplash.com/photo-1523800503107-2620f9e48f48?w=800&h=450&fit=crop",
  },
  {
    authorEmail: "lucas@example.com",
    content: "Sunrise surf session at Copacabana 🏄‍♂️ The waves were perfect this morning!",
    imageUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&h=450&fit=crop",
  },
  {
    authorEmail: "priya@example.com",
    content: "Morning yoga by the sea in Mumbai. Grateful for these quiet moments before the city wakes up. 🧘‍♀️",
    imageUrl: null,
  },
  {
    authorEmail: "emma@example.com",
    content: "Hiking the Great Ocean Road this weekend! Australia's coastline never gets old. Drop your favorite trail below 👇",
    imageUrl: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&h=450&fit=crop",
  },
  {
    authorEmail: "chen@example.com",
    content: "New skyscraper design approved! Architecture is how we shape the future of our cities. Excited to share more soon.",
    imageUrl: "https://images.unsplash.com/photo-1514565131-fce0801e5785?w=800&h=450&fit=crop",
  },
  {
    authorEmail: "isabella@example.com",
    content: "Salsa night in Bogotá! 💃 The energy here is unmatched. Come dance with us!",
    imageUrl: null,
  },
  {
    authorEmail: "james@example.com",
    content: "Rainy London evening, good book, great coffee. Sometimes the simple things are the best. ☕📚",
    imageUrl: null,
  },
  {
    authorEmail: "fatima@example.com",
    content: "Dubai skyline at dusk ✨ This city never stops amazing me. Where should I travel next?",
    imageUrl: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=800&h=450&fit=crop",
  },
  {
    authorEmail: "demo@globalhearts.com",
    content: "Just joined Global Hearts! Excited to connect with people from all over the world. Say hi if you're from my timezone! 🌍",
    imageUrl: null,
  },
];

async function main() {
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    console.log(`Database already has ${existingUsers} users — skipping seed to preserve accounts.`);
    return;
  }

  console.log("Seeding database...");

  await prisma.media.deleteMany();
  await prisma.pass.deleteMany();
  await prisma.story.deleteMany();
  await prisma.directMessage.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.voiceCall.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.postLike.deleteMany();
  await prisma.post.deleteMany();
  await prisma.follow.deleteMany();
  await prisma.message.deleteMany();
  await prisma.match.deleteMany();
  await prisma.like.deleteMany();
  await prisma.profile.deleteMany();
  await prisma.user.deleteMany();

  const userMap = new Map<string, string>();

  for (const userData of DEMO_USERS) {
    const passwordHash = await bcrypt.hash(userData.password, 12);
    const user = await prisma.user.create({
      data: {
        email: userData.email,
        passwordHash,
        profile: {
          create: {
            ...userData.profile,
            interests: JSON.stringify(userData.profile.interests),
            languages: JSON.stringify(userData.profile.languages),
            isComplete: true,
          },
        },
      },
    });
    userMap.set(userData.email, user.id);
    console.log(`Created user: ${userData.profile.name} (${userData.email})`);
  }

  const demoUserId = userMap.get("demo@globalhearts.com")!;
  const allUserIds = Array.from(userMap.values());

  for (const postData of DEMO_POSTS) {
    const authorId = userMap.get(postData.authorEmail);
    if (!authorId) continue;
    await prisma.post.create({
      data: {
        authorId,
        content: postData.content,
        imageUrl: postData.imageUrl,
      },
    });
  }
  console.log(`Created ${DEMO_POSTS.length} global posts`);

  for (const userId of allUserIds) {
    if (userId === demoUserId) continue;
    await prisma.follow.create({
      data: { followerId: demoUserId, followingId: userId },
    });
  }
  console.log("Demo user now follows everyone");

  const yukiId = userMap.get("yuki@example.com")!;
  const sophieId = userMap.get("sophie@example.com")!;
  await prisma.follow.create({ data: { followerId: yukiId, followingId: sophieId } });
  await prisma.follow.create({ data: { followerId: sophieId, followingId: yukiId } });

  const posts = await prisma.post.findMany({ take: 5 });
  for (const post of posts) {
    await prisma.postLike.create({ data: { userId: demoUserId, postId: post.id } });
    if (post.authorId !== demoUserId) {
      await prisma.comment.create({
        data: {
          postId: post.id,
          authorId: demoUserId,
          content: "Love this! So great to connect globally 🌍",
        },
      });
    }
  }
  console.log("Added likes and comments on posts");

  console.log(`\nSeeded ${DEMO_USERS.length} users successfully!`);
  console.log("\nDemo login: demo@globalhearts.com / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
