if ('serviceWorker' in navigator) { window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(err => console.log('SW fail: ', err)); }); }

// 🌟 তোমার ফায়ারবেসের আসল কানেকশন 🌟
const firebaseConfig = {
    apiKey: "AIzaSyBqZ7iacgwYZXWF0orRgpYYLCG_cY04qxo",
    authDomain: "pujo-koshagar.firebaseapp.com",
    databaseURL: "https://pujo-koshagar-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "pujo-koshagar",
    storageBucket: "pujo-koshagar.firebasestorage.app",
    messagingSenderId: "927682078309",
    appId: "1:927682078309:web:ed94de6f5056f0c152488c"
};

// ফায়ারবেস চালু করা হচ্ছে
firebase.initializeApp(firebaseConfig);
const database = firebase.database();

let pujoData = {};

const yearSelect = document.getElementById('year-select');
const dashboardCards = document.getElementById('dashboard-cards');
const messageContainer = document.getElementById('message-container');

// ক্লাবের তথ্য রিয়েল-টাইমে আনা হচ্ছে
database.ref('club_info').on('value', (snapshot) => {
    let info = snapshot.val();
    if(info && info.name !== '') {
        document.getElementById('display-club-name').innerText = info.name;
        document.getElementById('display-club-address').innerText = "📍 " + info.address;
        
        let contactsHTML = '';
        if(info.contact1) {
            let numClean = info.contact1.replace(/[^0-9+]/g, '');
            contactsHTML += `<a href="tel:${numClean}">📞 ${info.contact1}</a>`;
        }
        if(info.contact2) {
            let numClean = info.contact2.replace(/[^0-9+]/g, '');
            contactsHTML += `<a href="tel:${numClean}">📞 ${info.contact2}</a>`;
        }
        document.getElementById('display-club-contacts').innerHTML = contactsHTML;
    } else {
        document.getElementById('display-club-name').innerText = "আপনার ক্লাবের নাম";
        document.getElementById('display-club-address').innerText = "📍 অ্যাডমিন প্যানেল থেকে নাম সেট করুন";
        document.getElementById('display-club-contacts').innerHTML = `<span style="color:#7b82a0; font-size: 14px;">অ্যাডমিন প্যানেল থেকে ফোন নম্বর যোগ করুন</span>`;
    }
});

// হিসাবের ডেটা রিয়েল-টাইমে আনা হচ্ছে
database.ref('pujo_db').on('value', (snapshot) => {
    pujoData = snapshot.val() || {};
    loadDynamicYears();
    updateDashboard();
});

function loadDynamicYears() {
    const currentSelected = yearSelect.value;
    yearSelect.innerHTML = '';
    const years = Object.keys(pujoData).sort((a, b) => b - a);
    
    if(years.length === 0) {
        const option = document.createElement('option'); option.value = "2026"; option.textContent = "2026 সাল"; yearSelect.appendChild(option);
        return;
    }

    years.forEach(year => {
        const option = document.createElement('option'); option.value = year; option.textContent = year + " সাল"; yearSelect.appendChild(option);
    });

    let lastWorkedYear = localStorage.getItem('last_worked_year');
    if(currentSelected && years.includes(currentSelected)) { yearSelect.value = currentSelected; }
    else if(lastWorkedYear && years.includes(lastWorkedYear)) { yearSelect.value = lastWorkedYear; } 
    else { yearSelect.value = years[0]; }
}

function calculateTotal(dataObj) {
    if (!dataObj) return 0;
    return Object.values(dataObj).reduce((total, item) => total + (item.amount || 0), 0);
}

yearSelect.addEventListener('change', function() {
    localStorage.setItem('last_worked_year', this.value); 
    updateDashboard();
});

function updateDashboard() {
    const selectedYear = yearSelect.value;
    const yearData = pujoData[selectedYear];
    
    if (yearData) {
        dashboardCards.style.display = 'flex';
        messageContainer.innerHTML = '';
        const totalMukto = calculateTotal(yearData.mukto);
        const totalGuest = calculateTotal(yearData.guest);
        const totalMathapichu = calculateTotal(yearData.mathapichu);
        const totalAday = calculateTotal(yearData.aday);
        const totalKhoroch = calculateTotal(yearData.khoroch);

        document.getElementById('sum-mukto').innerText = "₹" + totalMukto;
        document.getElementById('sum-guest').innerText = "₹" + totalGuest;
        document.getElementById('sum-mathapichu').innerText = "₹" + totalMathapichu;
        document.getElementById('sum-aday').innerText = "₹" + totalAday;
        document.getElementById('sum-khoroch').innerText = "₹" + totalKhoroch;

        const netBalance = (totalMukto + totalGuest + totalMathapichu + totalAday) - totalKhoroch;
        const balanceElement = document.getElementById('net-balance');
        balanceElement.innerText = "₹" + netBalance;
        if(netBalance < 0) { balanceElement.style.color = '#ff4757'; balanceElement.style.textShadow = '0 0 10px rgba(255, 71, 87, 0.2)'; } 
        else { balanceElement.style.color = '#4cd137'; balanceElement.style.textShadow = '0 0 10px rgba(76, 209, 55, 0.2)'; }

        const noticeList = document.getElementById('notice-list-container');
        noticeList.innerHTML = '';
        if(yearData.notice) {
            Object.values(yearData.notice).forEach(n => { noticeList.innerHTML += `<li><span class="urgent">বিজ্ঞপ্তি:</span> ${n.name} <span class="date">${n.date}</span></li>`; });
        } else { noticeList.innerHTML = `<li><span class="date">এই বছরে কোনো নতুন নোটিশ নেই।</span></li>`; }
    } else {
        dashboardCards.style.display = 'none';
        messageContainer.innerHTML = `<div style="text-align: center; padding: 50px;"><h2 style="color: #ff6b6b;">কোনো তথ্য পাওয়া যায়নি!</h2></div>`;
    }
}

function openModal(category, title) {
    const selectedYear = yearSelect.value;
    if(!pujoData[selectedYear]) return;
    
    const dataObj = pujoData[selectedYear][category];
    document.getElementById('modal-title').innerText = title + " (" + selectedYear + ")";
    const tbody = document.getElementById('table-body');
    tbody.innerHTML = '';
    
    if(dataObj) {
        let index = 1;
        for(let key in dataObj) {
            let item = dataObj[key];
            tbody.innerHTML += `<tr><td>${index++}</td><td>${item.name}</td><td>${item.date}</td><td style="color: ${category === 'khoroch' ? '#ff4757' : '#4cd137'}; font-weight: bold;">₹${item.amount}</td></tr>`;
        }
    } else { tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:#7b82a0;">এখনও কোনো হিসাব যোগ করা হয়নি।</td></tr>`; }
    document.getElementById('data-modal').style.display = 'block';
}

function closeModal() { document.getElementById('data-modal').style.display = 'none'; }