// Purrdex privacy policy. Edit the details in config.js (operator, contactEmail, policyUpdated).
// If you change how Purrdex handles data, update this text too.
function policyHtml(cfg) {
  const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const who = e(cfg.operator || 'the Purrdex team');
  const mail = cfg.contactEmail ? `<a href="mailto:${e(cfg.contactEmail)}">${e(cfg.contactEmail)}</a>` : 'the contact address listed on our website';
  const updated = e(cfg.policyUpdated || '21 December 2026');
  const region = e(cfg.dataRegion || 'Sydney, Australia');
  return `
<p class="pmeta">Last updated ${updated}</p>

<h2>1. About this policy</h2>
<p>Purrdex is an app for logging the animals you spot. You take or choose a photo, Purrdex helps you name the animal, and the sighting is saved as a card in your collection. You can add friends, see their sightings, look at sightings on a map and send each other messages.</p>
<p>This policy explains what personal information Purrdex collects, why, who can see it, who we share it with, how long we keep it and what you can do about it. It applies to the Purrdex app and website. In this policy, "we", "us" and "our" mean ${who}, who run Purrdex. "You" means anyone who uses Purrdex.</p>
<p>We aim to handle personal information in line with the Australian Privacy Principles in the Privacy Act 1988 (Cth). We've tried to write this policy in plain English. If anything is unclear, contact us at ${mail}.</p>
<p>By creating an account you agree to your information being handled as described here. If you don't agree, please don't create an account.</p>

<h2>2. The short version</h2>
<ul>
<li>We collect your email address, the username and picture you choose, the sightings you save (photos, animal names, dates, places and map locations), your private notes, your friends list, your messages and your emoji reactions to messages.</li>
<li>Your sightings, including where they were taken, can be seen by you and the friends you've accepted. Anyone with a Purrdex account can see your username and profile picture so they can find you.</li>
<li>Your notes on sightings are private to you.</li>
<li>Messages can be read by you and the person you're messaging. Some messages are end-to-end encrypted, which means we can't read them at all.</li>
<li>When you ask Purrdex to identify an animal, the photo is sent to Anthropic, the company that makes the Claude AI model, to get an answer.</li>
<li>We use a small number of service providers to run Purrdex. Some of them are overseas.</li>
<li>We don't sell your personal information and we don't show ads.</li>
<li>You can delete sightings at any time, burn a chat to delete it for both people, and delete your whole account from your profile.</li>
</ul>

<h2>3. What we collect</h2>
<h3>Information you give us</h3>
<ul>
<li><b>Account details.</b> Your email address and a password. Your password is stored by our database provider in a scrambled (hashed) form, so we can't see it.</li>
<li><b>Profile.</b> The username you pick, the animal icon or photo you use as your picture, and the three sightings you choose as your favourites.</li>
<li><b>Sightings.</b> Each photo you save, along with the animal's name and category, a short description and fun fact, the date and time the photo was taken, a place name you type or accept, and, if available, the map location (latitude and longitude).</li>
<li><b>Notes.</b> Anything you write in the "My note" box on a sighting.</li>
<li><b>Friends.</b> Friend requests you send and receive, and who you are friends with.</li>
<li><b>Likes and comments.</b> The likes, super likes and comments you give on friends' sightings, and when.</li>
<li><b>Duels.</b> When you play a card duel with a friend: the three sightings you pick for it, each move you make, the result of each round, the winner and the points.</li>
<li><b>Messages.</b> The text, photos and stickers you send to friends, when they were sent and whether they've been read.</li>
<li><b>End-to-end encrypted messages.</b> For these, we only store an encrypted copy that we can't read, plus who sent it, who received it, when, whether it's been read, and a short code that identifies which device key was used. Emoji reactions in these chats are encrypted the same way.</li>
<li><b>Things you tell us directly.</b> If you email us, we keep the email and our reply.</li>
</ul>
<h3>Information from your device</h3>
<ul>
<li><b>Photo details.</b> Photos often carry hidden details (called EXIF data) such as the time they were taken and, if location was on in your camera, where. Purrdex reads the time and location from the photo on your phone to fill in your sighting. Before a photo is uploaded, Purrdex redraws it at a smaller size, which removes these hidden details from the uploaded file. The time and location are only saved if you save the sighting, and you can remove the location before saving.</li>
<li><b>Your current location.</b> If you take a photo inside Purrdex, or tap "Use my location", Purrdex asks your phone for your current location. Your phone will ask your permission first. You can say no, or change this later in your phone's settings, and Purrdex will still work without it.</li>
<li><b>Encryption keys.</b> If you use end-to-end encrypted messages, your phone creates a pair of keys. The private key stays on your phone. The public key is stored with your profile so your friends' phones can encrypt messages to you.</li>
</ul>
<h3>Information collected automatically</h3>
<ul>
<li><b>Technical information.</b> Like most online services, our providers automatically log technical details when your device connects, such as your IP address, browser type, device type, the time of the request and any errors. These logs are used to keep the service running and secure.</li>
<li><b>Usage counts.</b> We count how many animal identifications each account uses each day, so we can apply a fair daily limit. Likes are counted per day too, so everyone gets the same 3 likes and 1 super like.</li>
<li><b>Notifications.</b> If you turn on notifications, we store the address your phone's notification service (for example Apple or Google) gives us for your device, so we can send you alerts. We delete it when you turn notifications off or sign out on that phone.</li>
</ul>
<p>We don't use advertising trackers, we don't build profiles of you for advertising and we don't use analytics services that track you across other websites.</p>

<h2>4. How we use your information</h2>
<p>We use your information to:</p>
<ul>
<li>create and run your account, and let you sign in and reset your password;</li>
<li>save your sightings, notes and collection, and show them back to you;</li>
<li>identify animals in your photos when you ask;</li>
<li>work out a place name for a sighting's location;</li>
<li>show your sightings to your friends and show you theirs, including on the map;</li>
<li>let you find friends by username, send friend requests and send messages;</li>
<li>keep Purrdex secure, prevent misuse and fix problems;</li>
<li>apply limits, such as the daily limit on animal identifications;</li>
<li>reply when you contact us;</li>
<li>meet our legal obligations.</li>
</ul>
<p>We only use your information for these purposes, or for a related purpose you would reasonably expect, unless you agree otherwise or the law requires or allows it.</p>

<h2>5. Animal identification</h2>
<p>When you take or choose a photo, Purrdex sends a smaller copy of it to our server, which passes it to Anthropic's Claude API to identify the animal. If you type the animal's name, that text is sent along with the photo. The answer also says where the animal sits in the photo, so your card can be cropped around it. Your email address, username and location are not sent with it.</p>
<p>Anthropic is based in the United States. Under Anthropic's commercial terms, data sent through its API isn't used to train its models by default, and Anthropic keeps API data for a limited time for safety and legal reasons. You can read Anthropic's privacy policy on its website.</p>
<p>The identification is a best guess made by an AI model. It can be wrong. You can always correct the animal's name before you save. Please don't rely on Purrdex to decide whether an animal is safe to approach or handle.</p>

<h2>6. Who can see your information</h2>
<ul>
<li><b>Anyone with a Purrdex account</b> can see your username and profile picture, and can send you a friend request. Profile pictures you upload are stored so that anyone with the link to the image can view it.</li>
<li><b>Your friends</b>, meaning people whose friend request you accepted or who accepted yours, can see your sightings: the photos, animal names, descriptions, dates and times, place names and a rough map location (see section 7). They can also see your favourite three sightings, how many animals you've found, and how many likes and super likes each sighting has.</li>
<li><b>Likes.</b> The person whose sighting you like can see that you liked it. Other friends only see the number of likes.</li>
<li><b>Comments</b> are private. A comment can only be seen by the person who wrote it and the person whose sighting it's on. The owner of a sighting can delete comments on it.</li>
<li><b>Duels</b> can be seen by you and the friend you're playing. The move you pick in a round stays hidden from them until they've picked theirs too.</li>
<li><b>Only you</b> can see your notes on sightings and your email address.</li>
<li><b>Messages</b> can be read by you and the friend you're messaging. Photos sent in messages can only be opened by the two of you.</li>
<li><b>End-to-end encrypted messages</b> can only be read on the phones of the two people in the chat. We can see that a message was sent, by whom, to whom and when, but not what it says.</li>
<li><b>Us.</b> The people who run Purrdex can access the database and file storage when needed to run the service, investigate a problem or a report of misuse, or meet a legal obligation. We don't look through your sightings or messages for any other reason. We can't read end-to-end encrypted messages.</li>
</ul>
<p>If you remove a friend, they stop seeing your sightings straight away. Messages you've already exchanged stay in both your chat histories until either of you burns the chat or deletes their account.</p>
<p>Keep in mind that friends can take screenshots or copy what you share with them. Only accept friend requests from people you know and trust.</p>

<h2>7. Location and the map</h2>
<p>Sightings with a map location appear as pins on the Purrdex map. Your pins can be seen by you and your friends. Friends only get a rough location, rounded to a grid about 2 kilometres across, so they can't see the exact spot. The exact spot is stored separately and only you can see it. Place names (like a suburb) can still be seen by friends. If you take photos at home or somewhere you'd rather keep private, remove the location before saving (tap "Remove" under the Where box), or turn off location for your camera or for Purrdex in your phone's settings.</p>
<p>To show the map, your phone downloads map images (called tiles) from the OpenStreetMap Foundation's servers. To turn a location into a place name, your phone sends the latitude and longitude of the sighting to OpenStreetMap's Nominatim service. These requests come from your phone, so the OpenStreetMap Foundation receives your IP address and the area of the map you're looking at or the location being looked up. The OpenStreetMap Foundation is based in the United Kingdom and has its own privacy policy.</p>

<h2>8. Service providers and overseas disclosure</h2>
<p>We use these service providers to run Purrdex. They only handle your information to provide their service to us.</p>
<ul>
<li><b>Supabase</b> stores our database (your account, profile, sightings, notes, friends and messages), stores the photos, handles sign-in and runs the server code that sends photos for identification. Our Supabase data is hosted in ${region}. Supabase is a company based in the United States, and its staff and sub-processors may access data from other countries to support the service.</li>
<li><b>GitHub</b> (GitHub Pages) hosts the Purrdex website and app files. It receives technical information such as your IP address when you open Purrdex. GitHub is based in the United States and serves files from locations around the world.</li>
<li><b>Anthropic</b> identifies animals in photos, as described in section 5. Anthropic is based in the United States.</li>
<li><b>Your phone's notification service</b> (Apple for iPhones, Google for most Android phones and Chrome) delivers notifications if you turn them on. The notification is encrypted on our server before it's sent, so only your phone can read it. The service sees that a notification was sent to your device and when.</li>
<li><b>The OpenStreetMap Foundation</b> provides map tiles and place-name lookups, as described in section 7. It is based in the United Kingdom.</li>
</ul>
<p>Because some of these providers are overseas, your personal information may be stored or accessed outside Australia, including in the United States and the United Kingdom. We choose providers with strong security and privacy commitments, but overseas laws may differ from Australian law.</p>
<p>We may also disclose personal information if the law requires it, for example in response to a valid court order, or if we believe it's needed to prevent a serious threat to someone's life, health or safety.</p>
<p>If Purrdex is ever sold or merged with another business, your information may be transferred as part of that. We would tell you first and this policy would continue to apply to information collected under it.</p>
<p>We don't sell or rent your personal information to anyone, and we don't share it with advertisers.</p>

<h2>9. How we protect your information</h2>
<ul>
<li>All connections between your phone and Purrdex's services are encrypted (HTTPS).</li>
<li>Database rules decide who can read each record, so, for example, only you and your friends can read your sightings, and only the two people in a chat can read its messages. These rules are enforced by the database itself, not just by the app.</li>
<li>Photos are kept in private storage. The app gets short-lived links to open them, which expire after a few hours.</li>
<li>End-to-end encrypted messages are encrypted on the sender's phone with keys that only the two phones hold.</li>
<li>Passwords are stored hashed, not in plain text.</li>
<li>Access to the systems that run Purrdex is limited to the people who need it.</li>
</ul>
<p>No system is completely secure. Please use a strong password that you don't use anywhere else, and keep your phone locked.</p>
<p>If we have a data breach that is likely to cause serious harm, we'll notify the people affected and, where the law requires it, the Office of the Australian Information Commissioner (OAIC).</p>

<h2>10. How long we keep your information</h2>
<ul>
<li>We keep your account, profile, sightings, notes, friends and messages for as long as your account is open.</li>
<li>When you delete a sighting, the record and its photo are deleted straight away.</li>
<li>When either person in a chat burns it, all its messages, photos and reactions are deleted straight away, for both people. Purrdex doesn't save copies of messages on your phone, so they disappear from both phones too. Copies may remain in our providers' backups for a short time, as with any deletion, and someone could still have taken a screenshot before the chat was burned.</li>
<li>When you delete your account, your profile, sightings, photos, notes, friendships and messages (including messages that friends sent to you) are deleted. Some copies may remain in our providers' backups for a short time, usually up to a few weeks, before they're overwritten.</li>
<li>Technical logs kept by our providers are usually deleted within a few days to a few months, depending on the provider.</li>
<li>We keep emails you send us for as long as we need them to help you, and for a reasonable time afterwards in case you contact us again.</li>
</ul>

<h2>11. Your choices and rights</h2>
<ul>
<li><b>Seeing and changing your information.</b> You can see and edit most of your information in the app: your picture, your favourites, your notes and your sightings. To change your email address or get a copy of your information, contact us.</li>
<li><b>Deleting things.</b> You can delete any sighting from its card. You can burn any chat with the flame button at the top of the chat, which deletes it for both of you. You can delete your own comments, and comments on your sightings. You can delete your whole account from the bottom of your profile.</li>
<li><b>Location.</b> You can remove the location from a sighting before saving it, and you can turn location access on or off for Purrdex in your phone's settings.</li>
<li><b>Friends.</b> You can decline friend requests and remove friends at any time.</li>
<li><b>Notifications.</b> You can turn notifications on or off on your profile, or in your phone's settings.</li>
<li><b>Access and correction.</b> You can ask us for access to the personal information we hold about you, or ask us to correct it. We'll respond within 30 days. We may need to confirm your identity first.</li>
</ul>

<h2>12. Cookies and storage on your device</h2>
<p>Purrdex doesn't use advertising or tracking cookies. It stores a few things on your phone so it works properly:</p>
<ul>
<li>your sign-in session, so you stay signed in;</li>
<li>copies of the app's own files, so it opens quickly and can be added to your home screen;</li>
<li>whether you've dismissed tips;</li>
<li>your private encryption key, if you use end-to-end encrypted messages.</li>
</ul>
<p>Signing out removes your sign-in session. Clearing your browser's data for Purrdex removes the rest. If you clear it, your private encryption key is deleted, and encrypted messages sent to that key can no longer be opened.</p>

<h2>13. Children</h2>
<p>Purrdex is not meant for children under 13. If you're under 18, please check with a parent or guardian before using Purrdex, and only add friends you know in real life. If you believe a child under 13 has created an account, contact us and we'll delete it.</p>

<h2>14. Content you share</h2>
<p>Please only upload photos you have the right to share, and think about other people before you share photos of them or their homes. Don't use Purrdex to share anything illegal, harmful or that reveals another person's private information. We may remove content or close accounts that break these rules.</p>

<h2>15. Changes to this policy</h2>
<p>We may update this policy when Purrdex changes or the law changes. We'll change the date at the top when we do. If we make a significant change to how we handle your information, we'll let you know in the app before it takes effect.</p>

<h2>16. Questions and complaints</h2>
<p>If you have a question about this policy or a complaint about how we've handled your personal information, contact us at ${mail}. Please tell us what happened and how you'd like it fixed. We'll reply within 30 days.</p>
<p>If you're not happy with our response, you can complain to the Office of the Australian Information Commissioner (OAIC). You can find out how on the OAIC's website, oaic.gov.au, or by calling 1300 363 992.</p>
`;
}
