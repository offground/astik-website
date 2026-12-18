/* 자격 진위 확인 (verify.html, en/verify.html, ja/verify.html) */
(function () {
    'use strict';

    // ASTIK 자격 진위 조회 Apps Script 웹앱 주소 (읽기 전용)
    var VERIFY_URL = 'https://script.google.com/macros/s/AKfycbwS7y9uDwE3FZZYzuLZ6ypBoprbR3mFNH9_0qHrlcD_IvzsUNXiE0icURLxb9Hro1bxSg/exec';

    var LANG = (document.documentElement.lang || 'ko').slice(0, 2);

    var T = {
        ko: {
            id: '개인번호', name: '성명', count: '보유 자격', countUnit: '건',
            valid: '유효', expired: '유효기간 만료',
            regNo: '민간자격 등록번호', certNo: '자격증 발급번호', acquired: '취득일', period: '유효기간', official: null,
            needDigits: '개인번호 10자리를 입력해 주세요. (예: 0000-000000)',
            loading: '조회 중입니다…',
            notFound: '입력하신 개인번호로 등록된 ASTIK 자격이 없습니다. 번호를 다시 확인해 주세요.',
            error: '조회 중 오류가 발생했어요. 잠시 후 다시 시도해 주세요.',
            contactPre: '확인이 필요하면 ', contactLink: '문의 페이지', contactPost: ' 또는 astik@astik.co.kr로 연락해 주세요.',
            contactHref: 'contact.html',
            foot: function (d) { return '조회 기준일: ' + d + ' · 발급기관: 한국모험안전기술원(ASTIK)'; },
            locale: 'ko-KR'
        },
        en: {
            id: 'ID-Number', name: 'Name', count: 'Certificates', countUnit: '',
            valid: 'Valid', expired: 'Expired',
            regNo: 'Registration No. (Korea)', certNo: 'Certificate No.', acquired: 'Date of issue', period: 'Period of validity', official: 'Official title (Korean)',
            needDigits: 'Please enter the 10-digit ID-Number. (e.g. 0000-000000)',
            loading: 'Checking…',
            notFound: 'No ASTIK certificate is registered under this ID-Number. Please check the number and try again.',
            error: 'Something went wrong. Please try again in a moment.',
            contactPre: 'If you need help, please use the ', contactLink: 'contact page', contactPost: ' or email astik@astik.co.kr.',
            contactHref: 'contact.html',
            foot: function (d) { return 'Checked on: ' + d + ' · Issued by: Adventure Safety Technology Institute of Korea (ASTIK)'; },
            locale: 'en-GB'
        },
        ja: {
            id: '個人番号', name: '氏名', count: '保有資格', countUnit: '件',
            valid: '有効', expired: '有効期限切れ',
            regNo: '民間資格登録番号', certNo: '資格証発行番号', acquired: '取得日', period: '有効期間', official: '正式名称（韓国語）',
            needDigits: '個人番号（10桁）を入力してください。（例：0000-000000）',
            loading: '照会中です…',
            notFound: '入力された個人番号で登録されたASTIKの資格はありません。番号をもう一度ご確認ください。',
            error: '照会中にエラーが発生しました。しばらくしてから再度お試しください。',
            contactPre: 'ご不明な点は', contactLink: 'お問い合わせページ', contactPost: 'または astik@astik.co.kr までご連絡ください。',
            contactHref: 'contact.html',
            foot: function (d) { return '照会日：' + d + ' · 発行機関：韓国冒険安全技術院（ASTIK）'; },
            locale: 'ja-JP'
        }
    };
    var L = T[LANG] || T.ko;

    // 자격명 번역 (시트에 적힌 한국어 자격명 기준, 띄어쓰기 무시)
    var QUAL = {
        '모험시설지도자2급(운영요원)': { en: 'Adventure Park Instructor Lv.1', ja: 'アドベンチャーパーク インストラクター Lv.1' },
        '모험시설지도자1급(안전요원)': { en: 'Adventure Park Instructor Lv.2 (Rescuer)', ja: 'アドベンチャーパーク インストラクター Lv.2（レスキュー担当者）' },
        '하강레포츠지도자2급(운영요원)': { en: 'Zip-line / Zip-coaster Instructor Lv.1', ja: 'ジップライン／ジップコースター インストラクター Lv.1' },
        '하강레포츠지도자1급(안전요원)': { en: 'Zip-line / Zip-coaster Instructor Lv.2 (Rescuer)', ja: 'ジップライン／ジップコースター インストラクター Lv.2（レスキュー担当者）' },
        '모험시설PPE점검요원': { en: 'Adventure Facility PPE Inspector', ja: 'アドベンチャー施設 PPE点検員' },
        '모험시설점검요원': { en: 'Adventure Facility Operational Inspector', ja: 'アドベンチャー施設 運営点検員' },
        '오토빌레이관리요원': { en: 'Auto Belay Manager', ja: 'オートビレイ管理者' }
    };
    function qualName(ko) {
        if (LANG === 'ko') return ko;
        var m = QUAL[String(ko).replace(/\s+/g, '')];
        return (m && m[LANG]) || ko;
    }

    var form = document.getElementById('verifyForm');
    var input = document.getElementById('v-id');
    var btn = document.getElementById('verifyBtn');
    var box = document.getElementById('verifyResult');
    if (!form) return;

    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }

    function message(text, withContact) {
        box.innerHTML = '';
        var d = el('div', 'result-empty', text);
        if (withContact) {
            d.appendChild(document.createElement('br'));
            d.appendChild(document.createTextNode(L.contactPre));
            var a = el('a', null, L.contactLink);
            a.href = L.contactHref;
            d.appendChild(a);
            d.appendChild(document.createTextNode(L.contactPost));
        }
        box.appendChild(d);
    }

    function row(table, k, v) {
        var tr = el('tr');
        tr.appendChild(el('th', null, k));
        tr.appendChild(el('td', null, v));
        table.appendChild(tr);
    }

    function render(r) {
        box.innerHTML = '';
        var person = el('div', 'result-person');
        // 이름은 원래 표기(한글, 일부 가림) 그대로 보여줌
        [[L.id, r.id], [L.name, r.name], [L.count, r.quals.length + L.countUnit]].forEach(function (x) {
            var d = el('div');
            d.appendChild(el('span', null, x[0]));
            d.appendChild(el('strong', null, x[1]));
            person.appendChild(d);
        });
        box.appendChild(person);

        r.quals.forEach(function (q) {
            var card = el('div', 'result-card');
            var head = el('div', 'result-head');
            head.appendChild(el('strong', null, qualName(q.qual)));
            head.appendChild(el('span', 'badge ' + (q.valid ? 'ok' : 'bad'), q.valid ? L.valid : L.expired));
            card.appendChild(head);
            var t = el('table', 'result-table');
            if (L.official) row(t, L.official, q.qual);
            if (q.regNo) row(t, L.regNo, q.regNo);
            row(t, L.certNo, q.certNo);
            row(t, L.acquired, q.acquired);
            row(t, L.period, q.acquired + ' ~ ' + q.expires);
            card.appendChild(t);
            box.appendChild(card);
        });

        box.appendChild(el('p', 'result-foot', L.foot(new Date().toLocaleDateString(L.locale))));
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        var digits = input.value.replace(/\D/g, '');
        if (digits.length !== 10) {
            message(L.needDigits);
            input.focus();
            return;
        }
        btn.disabled = true;
        box.innerHTML = '';
        box.appendChild(el('p', 'result-foot', L.loading));
        fetch(VERIFY_URL + '?id=' + encodeURIComponent(digits.slice(0, 4) + '-' + digits.slice(4)))
            .then(function (res) { return res.json(); })
            .then(function (r) {
                if (!r.ok) return message(LANG === 'ko' && r.error ? r.error : L.error);
                if (!r.found) return message(L.notFound, true);
                render(r);
            })
            .catch(function () { message(L.error); })
            .then(function () { btn.disabled = false; });
    });

    // 입력할 때 0000-000000 형태로 맞춤
    input.addEventListener('input', function () {
        var d = input.value.replace(/\D/g, '').slice(0, 10);
        input.value = d.length > 4 ? d.slice(0, 4) + '-' + d.slice(4) : d;
    });

    // 언어 전환할 때 조회 중인 번호 유지
    function keepId(a) {
        a.addEventListener('click', function () {
            var d = input.value.replace(/\D/g, '');
            if (d.length === 10) a.href = a.getAttribute('href').split('?')[0] + '?id=' + d.slice(0, 4) + '-' + d.slice(4);
        });
    }
    Array.prototype.forEach.call(document.querySelectorAll('a.lang-switch, a.mobile-link'), function (a) {
        if (/verify\.html$/.test(a.getAttribute('href') || '')) keepId(a);
    });

    // verify.html?id=0000-000000 처럼 링크(QR)로 들어오면 바로 조회
    var m = location.search.match(/[?&]id=([\d-]{10,11})/);
    if (m) { input.value = m[1]; form.dispatchEvent(new Event('submit', { cancelable: true })); }
})();
