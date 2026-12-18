/* 자격 진위 확인 (verify.html) */
(function () {
    'use strict';

    // ASTIK 자격 진위 조회 Apps Script 웹앱 주소 (읽기 전용)
    var VERIFY_URL = 'https://script.google.com/macros/s/AKfycbwS7y9uDwE3FZZYzuLZ6ypBoprbR3mFNH9_0qHrlcD_IvzsUNXiE0icURLxb9Hro1bxSg/exec';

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
            d.appendChild(document.createTextNode('확인이 필요하면 '));
            var a = el('a', null, '문의 페이지');
            a.href = 'contact.html';
            d.appendChild(a);
            d.appendChild(document.createTextNode(' 또는 astik@astik.co.kr로 연락해 주세요.'));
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
        [['개인번호', r.id], ['성명', r.name], ['보유 자격', r.quals.length + '건']].forEach(function (x) {
            var d = el('div');
            d.appendChild(el('span', null, x[0]));
            d.appendChild(el('strong', null, x[1]));
            person.appendChild(d);
        });
        box.appendChild(person);

        r.quals.forEach(function (q) {
            var card = el('div', 'result-card');
            var head = el('div', 'result-head');
            head.appendChild(el('strong', null, q.qual));
            head.appendChild(el('span', 'badge ' + (q.valid ? 'ok' : 'bad'), q.valid ? '유효' : '유효기간 만료'));
            card.appendChild(head);
            var t = el('table', 'result-table');
            if (q.regNo) row(t, '민간자격 등록번호', q.regNo);
            row(t, '자격증 발급번호', q.certNo);
            row(t, '취득일', q.acquired);
            row(t, '유효기간', q.acquired + ' ~ ' + q.expires);
            card.appendChild(t);
            box.appendChild(card);
        });

        box.appendChild(el('p', 'result-foot',
            '조회 기준일: ' + new Date().toLocaleDateString('ko-KR') + ' · 발급기관: 한국모험안전기술원(ASTIK)'));
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        var digits = input.value.replace(/\D/g, '');
        if (digits.length !== 10) {
            message('개인번호 10자리를 입력해 주세요. (예: 2610-344946)');
            input.focus();
            return;
        }
        btn.disabled = true;
        box.innerHTML = '';
        box.appendChild(el('p', 'result-foot', '조회 중입니다…'));
        fetch(VERIFY_URL + '?id=' + encodeURIComponent(digits.slice(0, 4) + '-' + digits.slice(4)))
            .then(function (res) { return res.json(); })
            .then(function (r) {
                if (!r.ok) return message(r.error || '조회 중 오류가 발생했어요.');
                if (!r.found) return message('입력하신 개인번호로 등록된 ASTIK 자격이 없습니다. 번호를 다시 확인해 주세요.', true);
                render(r);
            })
            .catch(function () { message('조회 중 오류가 발생했어요. 잠시 후 다시 시도해 주세요.'); })
            .then(function () { btn.disabled = false; });
    });

    // 입력할 때 0000-000000 형태로 맞춤
    input.addEventListener('input', function () {
        var d = input.value.replace(/\D/g, '').slice(0, 10);
        input.value = d.length > 4 ? d.slice(0, 4) + '-' + d.slice(4) : d;
    });

    // verify.html?id=2610-344946 처럼 링크로 들어오면 바로 조회
    var m = location.search.match(/[?&]id=([\d-]{10,11})/);
    if (m) { input.value = m[1]; form.dispatchEvent(new Event('submit', { cancelable: true })); }
})();
