import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, doc, addDoc, getDoc,
onSnapshot, query, where, getDocs, updateDoc, setDoc } from
"https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

/* FIREBASE CONFIG */
const firebaseConfig={
 apiKey:"AIzaSyCufn5lJsYRhTyMpOSJL3o0AjUlGFgBdI8",
 authDomain:"simple-chat-77c11.firebaseapp.com",
 projectId:"simple-chat-77c11"
};

const app=initializeApp(firebaseConfig);
const db=getFirestore(app);

/* USER */
let myId=localStorage.uid||crypto.randomUUID();
localStorage.uid=myId;

let myName=localStorage.name||prompt("Username").toLowerCase();
localStorage.name=myName;

await setDoc(doc(db,"users",myId),{username:myName},{merge:true});

/* STATE */
let currentChat=null;

/* LOAD CHATS */
function loadChats(){
 const q=query(collection(db,"chats"),where("members","array-contains",myId));
 onSnapshot(q,s=>{
  chatList.innerHTML="";
  s.forEach(d=>{
   let div=document.createElement("div");
   div.innerHTML=`
   <div class="avatar">${d.data().name[0]}</div>
   ${d.data().name}`;
   div.onclick=()=>openChat(d.id);
   chatList.appendChild(div);
  });
 });
}
loadChats();

/* CREATE CHAT */
window.createChat=async()=>{
 let u=prompt("Usernames (comma)");
 if(!u)return;

 let members=[myId];
 let names=[myName];

 for(let n of u.split(",")){
  const q=query(collection(db,"users"),
   where("username","==",n.trim().toLowerCase()));
  const s=await getDocs(q);
  if(!s.empty){
   members.push(s.docs[0].id);
   names.push(n.trim());
  }
 }

 let chatName=prompt("Chat name")||names.join(", ");

 await addDoc(collection(db,"chats"),{
  name:chatName,
  members,
  admins:[myId],
  typing:""
 });
};

/* OPEN CHAT */
function openChat(id){
 currentChat=id;

 onSnapshot(collection(db,"chats",id,"messages"),s=>{
  msgs.innerHTML="";
  s.forEach(d=>{
   let m=d.data();
   let wrap=document.createElement("div");

   if(m.from!=myId){
    wrap.innerHTML=`
    <div class="username">${m.username}</div>
    <div class="msg other">${m.text}</div>`;
   }else{
    wrap.innerHTML=`
    <div class="msg you">${m.text}</div>`;
   }
   msgs.appendChild(wrap);
  });
  msgs.scrollTop=msgs.scrollHeight;
 });

 onSnapshot(doc(db,"chats",id),d=>{
  chatName.textContent=d.data().name;
  typing.textContent=d.data().typing||"";
 });
}

/* SEND MESSAGE */
window.send=async()=>{
 if(!text.value||!currentChat)return;

 await addDoc(collection(db,"chats",currentChat,"messages"),{
  from:myId,
  username:myName,
  text:text.value,
  ts:Date.now()
 });

 await updateDoc(doc(db,"chats",currentChat),{typing:""});
 text.value="";
};

/* TYPING */
window.typingNow=()=>{
 if(!currentChat)return;

 updateDoc(doc(db,"chats",currentChat),{
  typing:myName+" is typing..."
 });
};

/* ADMIN CHECK */
async function isAdmin(){
 const s=await getDoc(doc(db,"chats",currentChat));
 return s.data().admins.includes(myId);
}

/* RENAME */
window.renameChat=async()=>{
 if(!await isAdmin())return alert("Admin only");
 let n=prompt("New name");
 if(n)await updateDoc(doc(db,"chats",currentChat),{name:n});
};

/* ADD USER */
window.addMember=async()=>{
 if(!await isAdmin())return alert("Admin only");

 let u=prompt("Username");
 if(!u)return;

 const q=query(collection(db,"users"),
  where("username","==",u.toLowerCase()));
 const s=await getDocs(q);
 if(s.empty)return alert("Not found");

 let uid=s.docs[0].id;
 const ref=doc(db,"chats",currentChat);
 const snap=await getDoc(ref);

 let m=snap.data().members;
 if(m.includes(uid))return alert("Already in chat");

 m.push(uid);
 await updateDoc(ref,{members:m});
};

/* LEAVE */
window.leaveChat=async()=>{
 if(!confirm("Leave chat?"))return;

 const ref=doc(db,"chats",currentChat);
 const s=await getDoc(ref);

 let m=s.data().members.filter(i=>i!=myId);
 await updateDoc(ref,{members:m});

 currentChat=null;
 msgs.innerHTML="";
};

/* MUTE */
window.muteChat=()=>{
 localStorage["mute_"+currentChat]=true;
 alert("Muted");
};

/* INVITE LINK */
window.inviteLink=()=>{
 let l=location.href+"?invite="+currentChat;
 navigator.clipboard.writeText(l);
 alert("Invite copied");
};

/* KICK USER */
window.kickUser=async()=>{
 if(!await isAdmin())return alert("Admin only");

 let u=prompt("Username");
 const q=query(collection(db,"users"),
  where("username","==",u.toLowerCase()));
 const s=await getDocs(q);
 if(s.empty)return alert("Not found");

 let uid=s.docs[0].id;

 const ref=doc(db,"chats",currentChat);
 const snap=await getDoc(ref);

 let m=snap.data().members.filter(i=>i!=uid);
 await updateDoc(ref,{members:m});
};

/* CALL UI */
window.startCall=()=>{
 alert("Calling UI (WebRTC coming)");
};
