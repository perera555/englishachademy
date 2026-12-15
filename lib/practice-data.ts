// Practice Studio – karaoke conversation scripts (original content).
// The student picks a role; the other role is spoken by the app, the student's lines appear karaoke-style (silent).

export type Dialogue = {
  id: string;
  level: number;            // matches Level.order (1 = Pre-English … 8 = Exam Prep)
  title: string;
  scene: string;            // emoji backdrop
  setting: string;          // short description
  settingSi: string;
  roles: [{ name: string; avatar: string; voice: "f" | "m" }, { name: string; avatar: string; voice: "f" | "m" }];
  lines: { who: 0 | 1; text: string; si?: string }[];
};

export const DIALOGUES: Dialogue[] = [
  {
    id: "first-hello", level: 1, title: "Hello! Nice to meet you", scene: "🏫", setting: "Two new students meet at school.", settingSi: "අලුත් සිසුන් දෙදෙනෙක් පාසලේදී හමු වෙති.",
    roles: [{ name: "Anu", avatar: "👧", voice: "f" }, { name: "Kasun", avatar: "👦", voice: "m" }],
    lines: [
      { who: 0, text: "Hello! My name is Anu.", si: "හලෝ! මගේ නම අනු." },
      { who: 1, text: "Hi Anu. I am Kasun.", si: "හායි අනු. මම කසුන්." },
      { who: 0, text: "Nice to meet you, Kasun.", si: "ඔබව හමුවීම සතුටක්, කසුන්." },
      { who: 1, text: "Nice to meet you too. Where are you from?", si: "මටත් සතුටුයි. ඔබ කොහෙන්ද?" },
      { who: 0, text: "I am from Kandy. And you?", si: "මම මහනුවර සිට. ඔබ?" },
      { who: 1, text: "I am from Galle. See you in class!", si: "මම ගාල්ලේ සිට. පන්තියේදී හමුවෙමු!" },
      { who: 0, text: "Goodbye, Kasun!", si: "ගිහින් එන්නම්, කසුන්!" },
    ],
  },
  {
    id: "numbers-shop", level: 1, title: "How much is it?", scene: "🛒", setting: "Buying fruit at a small shop.", settingSi: "කුඩා කඩයකින් පලතුරු මිලදී ගැනීම.",
    roles: [{ name: "Customer", avatar: "🧑", voice: "m" }, { name: "Shopkeeper", avatar: "👩‍🦱", voice: "f" }],
    lines: [
      { who: 0, text: "Good morning. Can I have three bananas, please?", si: "සුබ උදෑසනක්. කෙසෙල් ගෙඩි තුනක් දෙන්න පුළුවන්ද?" },
      { who: 1, text: "Yes, of course. Here you are.", si: "ඔව්, අනිවාර්යයෙන්. මෙන්න." },
      { who: 0, text: "How much is it?", si: "කීයද?" },
      { who: 1, text: "It is sixty rupees.", si: "රුපියල් හැටයි." },
      { who: 0, text: "Here is one hundred rupees.", si: "මෙන්න රුපියල් සියයක්." },
      { who: 1, text: "Thank you. Your change is forty rupees.", si: "ස්තූතියි. ඔබේ ඉතිරි මුදල රුපියල් හතළිහයි." },
      { who: 0, text: "Thank you very much. Goodbye!", si: "බොහොම ස්තූතියි. ගිහින් එන්නම්!" },
    ],
  },
  {
    id: "my-family", level: 1, title: "This is my family", scene: "🏠", setting: "Showing a family photo to a friend.", settingSi: "මිතුරෙකුට පවුලේ ඡායාරූපයක් පෙන්වීම.",
    roles: [{ name: "Nimal", avatar: "🧒", voice: "m" }, { name: "Sita", avatar: "👧", voice: "f" }],
    lines: [
      { who: 1, text: "Is this your family photo?", si: "මේ ඔබේ පවුලේ ඡායාරූපයද?" },
      { who: 0, text: "Yes, it is. This is my mother.", si: "ඔව්. මේ මගේ අම්මා." },
      { who: 1, text: "She is very kind. Who is he?", si: "ඇය හරිම කාරුණිකයි. ඔහු කවුද?" },
      { who: 0, text: "He is my father. He is a farmer.", si: "ඔහු මගේ තාත්තා. ඔහු ගොවියෙක්." },
      { who: 1, text: "Do you have a sister?", si: "ඔබට සහෝදරියක් ඉන්නවාද?" },
      { who: 0, text: "Yes, I have one sister. Her name is Mala.", si: "ඔව්, මට එක් සහෝදරියක් ඉන්නවා. ඇයගේ නම මාලා." },
    ],
  },
  {
    id: "daily-routine", level: 2, title: "What do you do every day?", scene: "⏰", setting: "Two friends talk about their routines.", settingSi: "මිතුරන් දෙදෙනෙක් දිනචර්යාව ගැන කතා කරති.",
    roles: [{ name: "Dilini", avatar: "👩", voice: "f" }, { name: "Ravi", avatar: "👨", voice: "m" }],
    lines: [
      { who: 0, text: "What time do you get up, Ravi?", si: "රවී, ඔයා කීයටද නැගිටින්නේ?" },
      { who: 1, text: "I usually get up at six o'clock.", si: "මම සාමාන්‍යයෙන් හයට නැගිටිනවා." },
      { who: 0, text: "Do you have breakfast at home?", si: "ඔයා උදේ කෑම ගෙදරදීද කන්නේ?" },
      { who: 1, text: "Yes, I do. My mother cooks rice and curry.", si: "ඔව්. මගේ අම්මා බත් සහ කරි උයනවා." },
      { who: 0, text: "How do you go to work?", si: "ඔයා වැඩට යන්නේ කොහොමද?" },
      { who: 1, text: "I take the bus. It leaves at seven.", si: "මම බසයේ යනවා. ඒක හතට පිටත් වෙනවා." },
      { who: 0, text: "My sister doesn't take the bus. She walks.", si: "මගේ සහෝදරිය බසයේ යන්නේ නැහැ. ඇය ඇවිදිනවා." },
      { who: 1, text: "Walking is good exercise!", si: "ඇවිදීම හොඳ ව්‍යායාමයක්!" },
    ],
  },
  {
    id: "restaurant", level: 2, title: "At the restaurant", scene: "🍛", setting: "Ordering lunch at a restaurant.", settingSi: "අවන්හලක දිවා ආහාරය ඇණවුම් කිරීම.",
    roles: [{ name: "Guest", avatar: "🧑", voice: "m" }, { name: "Waiter", avatar: "🧑‍🍳", voice: "f" }],
    lines: [
      { who: 1, text: "Good afternoon. Are you ready to order?", si: "සුබ දහවලක්. ඇණවුම් කිරීමට සූදානම්ද?" },
      { who: 0, text: "Yes, please. I would like chicken fried rice.", si: "ඔව්. මට චිකන් ෆ්‍රයිඩ් රයිස් ඕනෑ." },
      { who: 1, text: "Would you like something to drink?", si: "බොන්න මොනවා හරි ඕනෙද?" },
      { who: 0, text: "A lime juice, please. Not too sweet.", si: "දෙහි යුෂ එකක්. වැඩිය පැණි රස එපා." },
      { who: 1, text: "Of course. Anything else?", si: "අනිවාර්යයෙන්. වෙන මොනවා හරි?" },
      { who: 0, text: "No, thank you. Can I have the bill later?", si: "නැහැ, ස්තූතියි. බිල පස්සේ දෙන්න පුළුවන්ද?" },
      { who: 1, text: "Certainly. Your food will be ready in ten minutes.", si: "අනිවාර්යයෙන්. ඔබේ කෑම මිනිත්තු දහයකින් සූදානම්." },
    ],
  },
  {
    id: "directions", level: 3, title: "Excuse me, where is the bank?", scene: "🗺️", setting: "Asking for directions in town.", settingSi: "නගරයේ මාර්ගය විමසීම.",
    roles: [{ name: "Tourist", avatar: "🧳", voice: "f" }, { name: "Local", avatar: "👴", voice: "m" }],
    lines: [
      { who: 0, text: "Excuse me. Is there a bank near here?", si: "සමාවෙන්න. මෙතැන ළඟ බැංකුවක් තියෙනවාද?" },
      { who: 1, text: "Yes, there is. Go straight and turn left at the clock tower.", si: "ඔව්. කෙළින්ම ගිහින් ඔරලෝසු කණුව ළඟින් වමට හැරෙන්න." },
      { who: 0, text: "Is it far from here?", si: "ඒක මෙතැන ඉඳන් දුරද?" },
      { who: 1, text: "No, it is about five minutes on foot.", si: "නැහැ, පයින් මිනිත්තු පහක් විතර." },
      { who: 0, text: "Is it next to the post office?", si: "ඒක තැපැල් කන්තෝරුව ළඟද?" },
      { who: 1, text: "No, it is opposite the post office, between the pharmacy and the bakery.", si: "නැහැ, තැපැල් කන්තෝරුව ඉදිරිපිට, ෆාමසිය සහ බේකරිය අතර." },
      { who: 0, text: "Thank you so much for your help!", si: "ඔබේ උදව්වට බොහොම ස්තූතියි!" },
      { who: 1, text: "You're welcome. Have a nice day!", si: "කමක් නැහැ. සුබ දවසක්!" },
    ],
  },
  {
    id: "weekend-past", level: 3, title: "What did you do last weekend?", scene: "🏖️", setting: "Colleagues talk on Monday morning.", settingSi: "සගයන් සඳුදා උදෑසන කතා කරති.",
    roles: [{ name: "Priya", avatar: "👩‍💼", voice: "f" }, { name: "Amal", avatar: "👨‍💼", voice: "m" }],
    lines: [
      { who: 0, text: "Good morning, Amal. Did you have a nice weekend?", si: "සුබ උදෑසනක් අමල්. සති අන්තය හොඳින් ගතවුණාද?" },
      { who: 1, text: "Yes, it was great. I went to the beach with my family.", si: "ඔව්, හරිම හොඳයි. මම පවුලත් එක්ක මුහුදු වෙරළට ගියා." },
      { who: 0, text: "That sounds lovely. Which beach did you visit?", si: "හරිම ලස්සනයි. ඔයා ගියේ මොන වෙරළටද?" },
      { who: 1, text: "We visited Unawatuna. We swam and ate fresh fish.", si: "අපි උණවටුනට ගියා. අපි පීනුවා, අලුත් මාළු කෑවා." },
      { who: 0, text: "I didn't go anywhere. I stayed at home and cleaned the house.", si: "මම කොහෙවත් ගියේ නැහැ. ගෙදර ඉඳන් ගෙදර පිරිසිදු කළා." },
      { who: 1, text: "Next time, you should come with us!", si: "ඊළඟ පාර, ඔයත් අපිත් එක්ක එන්න ඕනෑ!" },
    ],
  },
  {
    id: "doctor", level: 4, title: "At the doctor's", scene: "🏥", setting: "A patient explains a problem to a doctor.", settingSi: "රෝගියෙක් වෛද්‍යවරයාට ගැටලුවක් පැහැදිලි කරයි.",
    roles: [{ name: "Patient", avatar: "🤒", voice: "m" }, { name: "Doctor", avatar: "👩‍⚕️", voice: "f" }],
    lines: [
      { who: 1, text: "Good morning. What seems to be the problem?", si: "සුබ උදෑසනක්. මොකක්ද ප්‍රශ්නය?" },
      { who: 0, text: "I have had a headache and a fever since Tuesday.", si: "මට අඟහරුවාදා ඉඳන් හිසරදයක් සහ උණක් තියෙනවා." },
      { who: 1, text: "Have you taken any medicine?", si: "ඔබ කිසියම් බෙහෙතක් ගත්තාද?" },
      { who: 0, text: "Yes, I have taken paracetamol, but it hasn't helped much.", si: "ඔව්, පැරසිටමෝල් ගත්තා, නමුත් වැඩි සහනයක් නැහැ." },
      { who: 1, text: "Let me check your temperature. It is a little high.", si: "ඔබේ උෂ්ණත්වය බලන්නම්. ටිකක් වැඩියි." },
      { who: 0, text: "Is it serious, doctor?", si: "ඒක බරපතලද දොස්තර මහත්මිය?" },
      { who: 1, text: "I don't think so. Drink plenty of water and rest for two days.", si: "මම එහෙම හිතන්නේ නැහැ. වතුර ගොඩක් බොන්න, දවස් දෙකක් විවේක ගන්න." },
      { who: 0, text: "Thank you, doctor. I will follow your advice.", si: "ස්තූතියි දොස්තර මහත්මිය. මම ඔබේ උපදෙස් පිළිපදිනවා." },
    ],
  },
  {
    id: "travel-plans", level: 4, title: "Planning a trip", scene: "🚆", setting: "Friends plan a holiday to the hill country.", settingSi: "මිතුරන් කඳුකරයට නිවාඩුවක් සැලසුම් කරති.",
    roles: [{ name: "Tharu", avatar: "👩", voice: "f" }, { name: "Dilan", avatar: "👨", voice: "m" }],
    lines: [
      { who: 0, text: "What are you going to do during the holidays?", si: "නිවාඩු කාලයේ ඔයා මොනවද කරන්න යන්නේ?" },
      { who: 1, text: "I'm going to visit Ella. Would you like to come?", si: "මම ඇල්ලට යනවා. ඔයත් එන්න කැමතිද?" },
      { who: 0, text: "I'd love to! Is the train cheaper than the bus?", si: "හරිම කැමතියි! බසයට වඩා කෝච්චිය ලාභද?" },
      { who: 1, text: "Yes, and it's much more beautiful. It's the best journey in the country.", si: "ඔව්, ඒ වගේම ගොඩක් ලස්සනයි. රටේ හොඳම ගමන ඒකයි." },
      { who: 0, text: "Have you ever climbed Little Adam's Peak?", si: "ඔයා කවදා හරි ලිට්ල් ඇඩම්ස් පීක් නැගලා තියෙනවාද?" },
      { who: 1, text: "Not yet, but I think we will see an amazing sunrise.", si: "තාම නැහැ, නමුත් අපිට පුදුමාකාර හිරු උදාවක් දකින්න ලැබෙයි කියලා හිතනවා." },
      { who: 0, text: "Great. I'll book the tickets tonight.", si: "නියමයි. මම අද රෑ ටිකට් වෙන් කරන්නම්." },
    ],
  },
  {
    id: "job-interview", level: 5, title: "A job interview", scene: "💼", setting: "A candidate is interviewed for a hotel job.", settingSi: "හෝටල් රැකියාවක් සඳහා අපේක්ෂකයෙකුගේ සම්මුඛ පරීක්ෂණය.",
    roles: [{ name: "Candidate", avatar: "🧑‍💼", voice: "m" }, { name: "Manager", avatar: "👩‍💼", voice: "f" }],
    lines: [
      { who: 1, text: "Thank you for coming. Could you tell me a little about yourself?", si: "පැමිණීමට ස්තූතියි. ඔබ ගැන ටිකක් කියන්න පුළුවන්ද?" },
      { who: 0, text: "Certainly. I graduated in tourism and I have worked in a hotel for two years.", si: "අනිවාර්යයෙන්. මම සංචාරක කර්මාන්තය ගැන උපාධිය ලැබුවා, වසර දෙකක් හෝටලයක වැඩ කළා." },
      { who: 1, text: "Why do you want to work for our company?", si: "ඔබ අපේ ආයතනයේ වැඩ කරන්න කැමති ඇයි?" },
      { who: 0, text: "Your hotel is famous for excellent service, and I want to develop my career here.", si: "ඔබේ හෝටලය විශිෂ්ට සේවාව නිසා ප්‍රසිද්ධයි, මට මෙහි මගේ වෘත්තිය දියුණු කරගන්න ඕනෑ." },
      { who: 1, text: "What would you do if a guest complained about their room?", si: "අමුත්තෙක් කාමරය ගැන පැමිණිලි කළොත් ඔබ කුමක් කරනවාද?" },
      { who: 0, text: "I would listen carefully, apologise, and offer a solution as quickly as possible.", si: "මම හොඳින් සවන් දී, සමාව ඉල්ලා, හැකි ඉක්මනින් විසඳුමක් දෙනවා." },
      { who: 1, text: "That's a very good answer. Do you have any questions for us?", si: "ඒක හරිම හොඳ පිළිතුරක්. ඔබට අපෙන් අහන්න ප්‍රශ්න තියෙනවාද?" },
      { who: 0, text: "Yes. What training opportunities are available for new staff?", si: "ඔව්. අලුත් කාර්ය මණ්ඩලයට තියෙන පුහුණු අවස්ථා මොනවාද?" },
    ],
  },
  {
    id: "phone-complaint", level: 5, title: "Making a complaint by phone", scene: "📞", setting: "A customer calls about a faulty phone.", settingSi: "දෝෂ සහිත දුරකථනයක් ගැන පාරිභෝගිකයෙක් අමතයි.",
    roles: [{ name: "Customer", avatar: "🙋", voice: "f" }, { name: "Agent", avatar: "🎧", voice: "m" }],
    lines: [
      { who: 1, text: "Good morning, customer service. How can I help you?", si: "සුබ උදෑසනක්, පාරිභෝගික සේවාව. මම ඔබට කොහොමද උදව් කරන්නේ?" },
      { who: 0, text: "Hello. I bought a phone last week, but the screen stopped working.", si: "හලෝ. මම පසුගිය සතියේ දුරකථනයක් ගත්තා, නමුත් තිරය වැඩ කරන්නේ නැහැ." },
      { who: 1, text: "I'm sorry to hear that. Was it dropped or damaged by water?", si: "එය ඇසීම ගැන කනගාටුයි. එය බිම වැටුණාද නැත්නම් වතුරෙන් හානි වුණාද?" },
      { who: 0, text: "No, it wasn't. It was working when I was using it, and then it suddenly went black.", si: "නැහැ. මම පාවිච්චි කරනකොට වැඩ කළා, ඊට පස්සේ හදිසියේම කළු වුණා." },
      { who: 1, text: "If you bring it to our shop with the receipt, we will replace it.", si: "ඔබ රිසිට්පත සමඟ අපේ කඩයට ගෙනාවොත්, අපි එය මාරු කරනවා." },
      { who: 0, text: "Thank you. Will it be replaced on the same day?", si: "ස්තූතියි. එදිනම මාරු කරනවාද?" },
      { who: 1, text: "Yes, if the phone is in stock. I'll make a note on your account.", si: "ඔව්, තොගයේ තියෙනවා නම්. මම ඔබේ ගිණුමේ සටහනක් තබන්නම්." },
    ],
  },
  {
    id: "debate-tech", level: 6, title: "Is technology good for children?", scene: "📱", setting: "Two parents discuss screen time.", settingSi: "දෙමාපියන් දෙදෙනෙක් තිර කාලය ගැන සාකච්ඡා කරති.",
    roles: [{ name: "Nadee", avatar: "👩", voice: "f" }, { name: "Suresh", avatar: "👨", voice: "m" }],
    lines: [
      { who: 0, text: "I think children spend far too much time on their phones these days.", si: "මම හිතන්නේ මේ දවස්වල ළමයි දුරකථනවල ඕනෑවට වඩා කාලය ගත කරනවා." },
      { who: 1, text: "That may be true, but phones can also be a great learning tool.", si: "ඒක ඇත්ත වෙන්න පුළුවන්, නමුත් දුරකථන හොඳ ඉගෙනුම් මෙවලමක් වෙන්නත් පුළුවන්." },
      { who: 0, text: "Although they can help, they must be distracting during homework.", si: "ඒවා උදව් වුණත්, ගෙදර වැඩ කරන අතරතුර ඒවා අවධානය අඩු කරනවා ඇති." },
      { who: 1, text: "Whereas some apps waste time, others teach languages and science.", si: "සමහර යෙදුම් කාලය නාස්ති කළත්, තවත් ඒවා භාෂා සහ විද්‍යාව උගන්වනවා." },
      { who: 0, text: "If I had known how addictive games were, I would have set rules earlier.", si: "ක්‍රීඩා කොච්චර ඇබ්බැහි කරවනවාද කියලා දැනගෙන හිටියා නම්, මම කලින්ම නීති දානවා." },
      { who: 1, text: "Despite the risks, I believe clear limits are better than a complete ban.", si: "අවදානම් තිබුණත්, සම්පූර්ණ තහනමකට වඩා පැහැදිලි සීමා හොඳයි කියලා මම විශ්වාස කරනවා." },
    ],
  },
  {
    id: "academic-seminar", level: 7, title: "University seminar discussion", scene: "🎓", setting: "Students discuss research in a seminar.", settingSi: "සම්මන්ත්‍රණයක සිසුන් පර්යේෂණ ගැන සාකච්ඡා කරති.",
    roles: [{ name: "Student", avatar: "🧑‍🎓", voice: "m" }, { name: "Lecturer", avatar: "👩‍🏫", voice: "f" }],
    lines: [
      { who: 1, text: "What did the study suggest about urban green spaces?", si: "නාගරික හරිත අවකාශ ගැන අධ්‍යයනය යෝජනා කළේ මොනවාද?" },
      { who: 0, text: "The findings suggest that parks may significantly reduce stress levels.", si: "උද්‍යාන ආතතිය සැලකිය යුතු ලෙස අඩු කළ හැකි බව සොයාගැනීම් යෝජනා කරයි." },
      { who: 1, text: "Is the evidence conclusive, in your view?", si: "ඔබේ මතය අනුව සාක්ෂි තීරණාත්මකද?" },
      { who: 0, text: "Not entirely. The sample was relatively small, so further research is needed.", si: "සම්පූර්ණයෙන් නොවේ. නියැදිය සාපේක්ෂව කුඩා නිසා තවත් පර්යේෂණ අවශ්‍යයි." },
      { who: 1, text: "What would you recommend to city planners?", si: "නගර සැලසුම්කරුවන්ට ඔබ නිර්දේශ කරන්නේ මොනවාද?" },
      { who: 0, text: "Not only should they protect existing parks, but they should also include green roofs.", si: "ඔවුන් පවතින උද්‍යාන ආරක්ෂා කිරීම පමණක් නොව, හරිත වහලද ඇතුළත් කළ යුතුයි." },
    ],
  },
  {
    id: "ielts-part1", level: 8, title: "IELTS Speaking Part 1 – Home town", scene: "🗣️", setting: "An IELTS examiner asks Part 1 questions. Give full answers with a reason.", settingSi: "IELTS පරීක්ෂකයෙක් Part 1 ප්‍රශ්න අසයි. හේතුවක් සහිතව සම්පූර්ණ පිළිතුරු දෙන්න.",
    roles: [{ name: "Candidate", avatar: "🧑", voice: "m" }, { name: "Examiner", avatar: "🧑‍⚖️", voice: "f" }],
    lines: [
      { who: 1, text: "Let's talk about your home town. Where is your home town?", si: "ඔබේ උපන් නගරය ගැන කතා කරමු. එය කොහේද?" },
      { who: 0, text: "My home town is Kandy, a historic city in the central hills of Sri Lanka.", si: "මගේ උපන් නගරය මහනුවර, ශ්‍රී ලංකාවේ මධ්‍යම කඳුකරයේ ඓතිහාසික නගරයකි." },
      { who: 1, text: "What do you like most about it?", si: "ඔබ එහි වඩාත්ම කැමති මොකටද?" },
      { who: 0, text: "What I like most is the cool climate, because it is much more comfortable than Colombo.", si: "මම වඩාත්ම කැමති සිසිල් දේශගුණයට, මොකද එය කොළඹට වඩා ගොඩක් සුවපහසුයි." },
      { who: 1, text: "Has your home town changed much in recent years?", si: "මෑත වසරවල ඔබේ නගරය බොහෝ වෙනස් වී තිබේද?" },
      { who: 0, text: "Yes, it has become much busier, mainly because tourism has grown rapidly.", si: "ඔව්, සංචාරක කර්මාන්තය වේගයෙන් වර්ධනය වූ නිසා එය බොහෝ කාර්යබහුල වී ඇත." },
      { who: 1, text: "Would you like to live there in the future?", si: "අනාගතයේ ඔබ එහි ජීවත් වීමට කැමතිද?" },
      { who: 0, text: "Definitely. Although I may study abroad, I would love to return and raise a family there.", si: "අනිවාර්යයෙන්. මම විදේශයක ඉගෙන ගත්තත්, ආපසු පැමිණ එහි පවුලක් ගොඩනඟන්න කැමතියි." },
    ],
  },
  {
    id: "ielts-part3", level: 8, title: "IELTS Speaking Part 3 – Education", scene: "📚", setting: "Discussion questions – answer with a reason and an example (A-R-E).", settingSi: "සාකච්ඡා ප්‍රශ්න – හේතුවක් සහ උදාහරණයක් සමඟ පිළිතුරු දෙන්න.",
    roles: [{ name: "Candidate", avatar: "🧑", voice: "f" }, { name: "Examiner", avatar: "🧑‍⚖️", voice: "m" }],
    lines: [
      { who: 1, text: "Do you think online learning will replace traditional schools?", si: "ඔන්ලයින් ඉගෙනීම සාම්ප්‍රදායික පාසල් වෙනුවට එයි කියා ඔබ සිතනවාද?" },
      { who: 0, text: "I don't think it will replace them completely, because children need social interaction. For example, teamwork is learned best in a classroom.", si: "එය සම්පූර්ණයෙන්ම ආදේශ නොවේ, මොකද ළමයින්ට සමාජ සම්බන්ධතා අවශ්‍යයි. උදාහරණයක් ලෙස, කණ්ඩායම් වැඩ පන්ති කාමරයේ හොඳින්ම ඉගෙන ගනී." },
      { who: 1, text: "What are the main advantages of studying online?", si: "ඔන්ලයින් ඉගෙනීමේ ප්‍රධාන වාසි මොනවාද?" },
      { who: 0, text: "The biggest advantage is flexibility. Students in remote villages can access top lecturers without travelling to the city.", si: "විශාලතම වාසිය නම්‍යශීලීත්වයයි. දුර ගම්මානවල සිසුන්ට නගරයට නොගොස් හොඳම කථිකාචාර්යවරුන්ට ප්‍රවේශ විය හැකිය." },
      { who: 1, text: "Should governments provide free internet for students?", si: "රජයන් සිසුන්ට නොමිලේ අන්තර්ජාලය ලබා දිය යුතුද?" },
      { who: 0, text: "In my view, yes. Internet access has become as essential as textbooks, so it should be treated as a basic educational resource.", si: "මගේ මතය අනුව, ඔව්. අන්තර්ජාලය පෙළපොත් තරම්ම අත්‍යවශ්‍ය වී ඇති නිසා එය මූලික අධ්‍යාපන සම්පතක් ලෙස සැලකිය යුතුයි." },
    ],
  },
  {
    id: "pte-retell", level: 8, title: "PTE – Retell and Answer Short Questions", scene: "🎙️", setting: "Practise PTE-style short answers and a retell. Speak smoothly without long pauses.", settingSi: "PTE ආකාරයේ කෙටි පිළිතුරු සහ නැවත කීම පුහුණු වන්න. දිගු නැවතීම් නැතිව සුමටව කතා කරන්න.",
    roles: [{ name: "You", avatar: "🧑", voice: "m" }, { name: "Computer", avatar: "💻", voice: "f" }],
    lines: [
      { who: 1, text: "What do we call the person who flies an aeroplane?", si: "ගුවන් යානයක් පදවන පුද්ගලයාට කියන්නේ කුමක්ද?" },
      { who: 0, text: "A pilot.", si: "ගුවන් නියමුවා." },
      { who: 1, text: "How many sides does a triangle have?", si: "ත්‍රිකෝණයකට පැති කීයක් තිබේද?" },
      { who: 0, text: "Three.", si: "තුනයි." },
      { who: 1, text: "Now retell the lecture about recycling in your own words.", si: "දැන් ප්‍රතිචක්‍රීකරණය පිළිබඳ දේශනය ඔබේම වචනවලින් නැවත කියන්න." },
      { who: 0, text: "The lecture was about recycling. The speaker explained that only a small percentage of plastic is recycled. In conclusion, the speaker recommended reducing single-use plastics.", si: "දේශනය ප්‍රතිචක්‍රීකරණය ගැනයි. ප්ලාස්ටික්වලින් කුඩා ප්‍රතිශතයක් පමණක් ප්‍රතිචක්‍රීකරණය වන බව කථිකයා පැහැදිලි කළේය. අවසානයේ, තනි භාවිත ප්ලාස්ටික් අඩු කිරීමට නිර්දේශ කළේය." },
    ],
  },
];

/** Self-introduction and personal talks – read karaoke-style, then personalise. */
export type Monologue = { id: string; level: number; title: string; scene: string; text: string; tipSi: string };

export const MONOLOGUES: Monologue[] = [
  { id: "intro-1", level: 1, title: "About me – first introduction", scene: "🙋",
    text: "Hello! My name is Anu. I am twelve years old. I am from Kandy. I live with my mother, my father and my sister. I like music and cats. Thank you.",
    tipSi: "මුලින් මෙය කියවා, පසුව ඔබේම නම, වයස සහ ගම යොදා නැවත කියන්න." },
  { id: "intro-2", level: 2, title: "About me – my daily life", scene: "🙋",
    text: "Good morning. My name is Kasun and I am a student. I live in Galle with my family. Every day I get up at six o'clock and I go to school by bus. After school I usually play cricket with my friends. In the evening I do my homework and help my mother. I like English because it helps me talk to people from other countries.",
    tipSi: "ඔබේ දිනචර්යාව අනුව වාක්‍ය වෙනස් කර නැවත කියන්න." },
  { id: "intro-3", level: 3, title: "About me – my past and my skills", scene: "🙋",
    text: "Hi, I'm Dilini. I was born in Matara, but I moved to Colombo three years ago. Last year I finished school and started working in a bank. I can speak Sinhala, Tamil and some English. I can't swim yet, but I am learning. At the weekends I visit my parents and we cook together.",
    tipSi: "අතීත කාලය (was, moved, started) සහ can / can't භාවිතය ගැන අවධානය යොමු කරන්න." },
  { id: "intro-4", level: 4, title: "About me – my experiences and plans", scene: "🙋",
    text: "Let me introduce myself. My name is Ravi and I have worked as a software developer for two years. I have visited India twice, but I have never travelled to Europe. Next year I am going to start a master's degree, because I want to become a team leader. I think English will be the most important skill in my career.",
    tipSi: "have + past participle සහ going to භාවිතය පුහුණු වන්න." },
  { id: "intro-5", level: 5, title: "Job interview – tell me about yourself", scene: "💼",
    text: "Thank you for the opportunity. I graduated in business management from the University of Kelaniya, where I was the leader of the student finance society. Since then, I have worked in a company that exports tea to Europe. If I were given this position, I would use my experience to improve customer relationships, which I believe is the key to long-term success.",
    tipSi: "රැකියා සම්මුඛ පරීක්ෂණයක් සඳහා ඔබේම අධ්‍යාපනය සහ අත්දැකීම් එකතු කරන්න." },
  { id: "intro-6", level: 6, title: "A presentation – my greatest achievement", scene: "🏆",
    text: "Today I would like to talk about my greatest achievement. Two years ago, our village had no library. Although we had very little money, a group of friends and I decided to change that. We collected more than two thousand books from donors. If we hadn't worked together, we would never have succeeded. Now, over a hundred children use the library every week.",
    tipSi: "ඔබේම ජයග්‍රහණයක් ගැන මෙම ව්‍යුහය භාවිතා කර ඉදිරිපත් කිරීමක් කරන්න." },
  { id: "intro-7", level: 7, title: "Academic introduction – my research interest", scene: "🎓",
    text: "My research interest lies in sustainable tourism. Evidence suggests that tourism can significantly benefit rural economies; however, it may also damage fragile ecosystems. Not only do I aim to measure these effects, but I also hope to propose practical policies that balance economic growth with environmental protection.",
    tipSi: "ශාස්ත්‍රීය වචන සහ hedging (suggests, may) භාවිතය පුහුණු වන්න." },
  { id: "intro-8", level: 8, title: "IELTS Part 2 – describe a person who inspires you", scene: "🗣️",
    text: "I'd like to talk about my grandmother, who has inspired me throughout my life. She grew up in a small village and left school at fourteen, yet she taught herself to read English using old newspapers. What impresses me most is her determination. Even at the age of seventy, she still learns something new every day. She has shown me that it is never too late to improve yourself, and that is why I admire her so much.",
    tipSi: "IELTS Part 2 සඳහා: කවුද, කොහොමද දන්නේ, මොකද කළේ, ඇයි ආශ්වාදයක් වෙන්නේ – මිනිත්තු 2ක් කතා කරන්න." },
  { id: "intro-9", level: 8, title: "PTE – Describe Image template", scene: "📊",
    text: "The image shows the number of tourists who visited Sri Lanka in four months. The highest number was in December, at around two hundred thousand. The lowest was in May, at about one hundred thousand. January and August were similar. Overall, it can be seen that the end of the year is the busiest period for tourism.",
    tipSi: "මෙම ආකෘතිය ඕනෑම ප්‍රස්ථාරයකට භාවිතා කරන්න: shows → highest → lowest → overall." },
];

export const LEVEL_NAMES: Record<number, string> = {
  1: "Level 1 · Pre-English", 2: "Level 2 · Basic", 3: "Level 3 · Elementary", 4: "Level 4 · Pre-Intermediate",
  5: "Level 5 · Intermediate", 6: "Level 6 · Upper-Intermediate", 7: "Level 7 · Advanced", 8: "Level 8 · IELTS & PTE",
};
