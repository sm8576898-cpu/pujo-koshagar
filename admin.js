// 🌟 ফায়ারবেসের আসল কানেকশন 🌟
const firebaseConfig = {
    apiKey: "AIzaSyBqZ7iacgwYZXWF0orRgpYYLCG_cY04qxo",
    authDomain: "pujo-koshagar.firebaseapp.com",
    databaseURL: "https://pujo-koshagar-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "pujo-koshagar",
    storageBucket: "pujo-koshagar.firebasestorage.app",
    messagingSenderId: "927682078309",
    appId: "1:927682078309:web:ed94de6f5056f0c152488c"
};

firebase.initializeApp(firebaseConfig);
const database = firebase.database();

let currentCategory = 'mukto';
let editKey = null; // রিয়েল-টাইম ডেটাবেসের ইউনিক Key

function checkLogin() {
    const pass = document.getElementById('admin-pass').value;
    if(pass === '2580') { 
        document.getElementById('login-section').style.display = 'none';
        document.getElementById('admin-dashboard').style.display = 'block';
        document.getElementById('logout-btn').style.display = 'inline-block';
        document.getElementById('entry-date').valueAsDate = new Date();
        
        let lastWorkedYear = localStorage.getItem('last_worked_year');
        if(lastWorkedYear) { document.getElementById('entry-year').value = lastWorkedYear; }
        
        loadTableData(); 
    } else {
        alert('❌ ভুল পাসওয়ার্ড! আবার চেষ্টা করুন।');
    }
}

function showForm(type, event) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');

    if(type === 'clubinfo') {
        document.getElementById('entry-form-area').style.display = 'none';
        document.getElementById('club-info-area').style.display = 'block';
        loadClubInfoAdmin();
        return;
    }

    document.getElementById('entry-form-area').style.display = 'block';
    document.getElementById('club-info-area').style.display = 'none';

    currentCategory = type;
    editKey = null; 
    document.getElementById('submit-btn').innerText = 'ডেটা সেভ করুন';
    document.getElementById('entry-name').value = '';
    if(type !== 'notice') document.getElementById('entry-amount').value = '';

    const title = document.getElementById('form-title');
    const labelName = document.getElementById('label-name');
    const amountGroup = document.getElementById('amount-group');
    const dateGroup = document.getElementById('date-group');

    if(type === 'notice') {
        amountGroup.style.display = 'none';
        dateGroup.style.display = 'none';
        labelName.innerHTML = 'নোটিশের বিবরণ';
        title.innerHTML = '📌 নতুন নোটিশ বা বিজ্ঞপ্তি দিন'; title.style.color = '#fca311';
    } else {
        amountGroup.style.display = 'block';
        dateGroup.style.display = 'block';
        labelName.innerHTML = 'নাম / বিবরণ';
        if(type === 'mukto') { title.innerHTML = '📝 মুক্ত হস্তে দান'; title.style.color = '#4cd137'; }
        else if (type === 'guest') { title.innerHTML = '🎟️ গেস্ট কার্ড বিলি'; title.style.color = '#4cd137'; }
        else if (type === 'mathapichu') { title.innerHTML = '👥 মাথাপিছু চাঁদা'; title.style.color = '#4cd137'; }
        else if (type === 'aday') { title.innerHTML = '₹ আদায়ের হিসাব'; title.style.color = '#fbc531'; }
        else if (type === 'khoroch') { title.innerHTML = '📉 খরচের হিসাব'; title.style.color = '#e84118'; }
    }
    loadTableData(); 
}

function loadClubInfoAdmin() {
    database.ref('club_info').once('value').then((snapshot) => {
        let info = snapshot.val() || { name: '', address: '', contact1: '', contact2: '' };
        document.getElementById('club-name').value = info.name;
        document.getElementById('club-address').value = info.address;
        document.getElementById('club-contact1').value = info.contact1;
        document.getElementById('club-contact2').value = info.contact2;
    });
}

function saveClubInfo() {
    let info = {
        name: document.getElementById('club-name').value,
        address: document.getElementById('club-address').value,
        contact1: document.getElementById('club-contact1').value,
        contact2: document.getElementById('club-contact2').value
    };
    
    database.ref('club_info').set(info).then(() => {
        const msg = document.getElementById('club-success-msg');
        msg.style.display = 'block';
        setTimeout(() => { msg.style.display = 'none'; }, 3000);
    });
}

// 🌟 রিয়েল-টাইমে টেবিল লোড করা 🌟
function loadTableData() {
    const year = document.getElementById('entry-year').value;
    if(year) { localStorage.setItem('last_worked_year', year); }

    database.ref(`pujo_db/${year}/${currentCategory}`).on('value', (snapshot) => {
        const data = snapshot.val();
        const tbody = document.getElementById('admin-table-body');
        tbody.innerHTML = '';

        if (!data) {
            tbody.innerHTML = `<tr><td colspan="3" style="text-align:center; color:#7b82a0;">এই বছরে এখনও কোনো এন্ট্রি নেই।</td></tr>`;
            return;
        }

        for(let key in data) {
            let item = data[key];
            let amountText = currentCategory === 'notice' ? 'N/A' : `₹${item.amount}`;
            let amountColor = currentCategory === 'khoroch' ? '#ff4757' : '#4cd137';

            tbody.innerHTML += `
                <tr>
                    <td>${item.name} <br> <span style="font-size:11px; color:#7b82a0;">${item.date}</span></td>
                    <td style="color: ${amountColor}; font-weight: bold;">${amountText}</td>
                    <td>
                        <button class="action-btn edit-btn" onclick="editEntry('${key}')">Edit</button>
                        <button class="action-btn delete-btn" onclick="deleteEntry('${key}')">Delete</button>
                    </td>
                </tr>
            `;
        }
    });
}

function deleteEntry(key) {
    if(confirm("আপনি কি নিশ্চিত যে এই এন্ট্রি মুছে ফেলতে চান?")) {
        const year = document.getElementById('entry-year').value;
        database.ref(`pujo_db/${year}/${currentCategory}/${key}`).remove();
    }
}

function editEntry(key) {
    const year = document.getElementById('entry-year').value;
    database.ref(`pujo_db/${year}/${currentCategory}/${key}`).once('value').then((snapshot) => {
        const item = snapshot.val();
        document.getElementById('entry-name').value = item.name;
        document.getElementById('entry-amount').value = item.amount || '';
        if(item.date) document.getElementById('entry-date').value = item.date;

        editKey = key; 
        document.getElementById('submit-btn').innerText = 'আপডেট করুন (Update)';
        window.scrollTo(0, 0); 
    });
}

function submitData() {
    const year = document.getElementById('entry-year').value;
    const name = document.getElementById('entry-name').value;
    const amount = document.getElementById('entry-amount').value;
    let date = document.getElementById('entry-date').value;

    if(currentCategory === 'notice') {
        if(name === '') { alert('⚠️ দয়া করে নোটিশ লিখুন!'); return; }
        date = new Date().toISOString().split('T')[0];
    } else {
        if(name === '' || amount === '' || date === '') { alert('⚠️ সমস্ত তথ্য দিন!'); return; }
    }

    const newData = { name: name, amount: currentCategory === 'notice' ? 0 : Number(amount), date: date };

    if (editKey) {
        database.ref(`pujo_db/${year}/${currentCategory}/${editKey}`).set(newData).then(() => {
            editKey = null; 
            document.getElementById('submit-btn').innerText = 'ডেটা সেভ করুন';
            showSuccessMsg();
        });
    } else {
        database.ref(`pujo_db/${year}/${currentCategory}`).push(newData).then(() => {
            showSuccessMsg();
        });
    }
}

function showSuccessMsg() {
    const successMsg = document.getElementById('success-msg');
    successMsg.style.display = 'block';
    document.getElementById('entry-name').value = '';
    if(currentCategory !== 'notice') document.getElementById('entry-amount').value = '';
    setTimeout(() => { successMsg.style.display = 'none'; }, 3000);
}