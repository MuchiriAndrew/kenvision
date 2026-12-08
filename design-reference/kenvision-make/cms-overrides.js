/* Text overrides from Payload for the exported Figma Make screens. */
(function () {
  var filename = location.pathname.split('/').pop() || 'index.html';
  var slug = filename === 'index.html'
    ? 'home'
    : filename.replace(/\.html$/i, '').replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
  var params = new URLSearchParams(location.search);
  var endpoint = '/api/cms/content-pages?slug=' + encodeURIComponent(slug);
  var preview = params.get('preview');
  if (preview) endpoint += '&preview=' + encodeURIComponent(preview);

  function applyOverrides(doc) {
    if (!doc || !Array.isArray(doc.copyOverrides)) return;
    var root = document.getElementById('dc-root');
    if (!root) return;
    doc.copyOverrides.forEach(function (item) {
      if (!item || !/^(h1|h2|h3|p|a|button|label|th|td|small|strong|li|summary)$/.test(item.target) || !Number.isInteger(Number(item.index))) return;
      var nodes = root.querySelectorAll(item.target);
      var node = nodes[Number(item.index)];
      if (node && typeof item.content === 'string') {
        var walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        var textNodes = [];
        while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) textNodes.push(walker.currentNode);
        if (textNodes.length) {
          textNodes[0].nodeValue = item.content;
          textNodes.slice(1).forEach(function (textNode) { textNode.nodeValue = ''; });
        } else node.insertBefore(document.createTextNode(item.content), node.firstChild);
      }
    });
  }

  var root = document.getElementById('dc-root');
  if (root) root.addEventListener('dc:render', function () { if (window.__kenvisionCMSPage) applyOverrides(window.__kenvisionCMSPage); });
  fetch(endpoint, { credentials: 'same-origin' })
    .then(function (response) { return response.ok ? response.json() : null; })
    .then(function (result) {
      var page = result && result.docs && result.docs[0];
      if (!page) return;
      window.__kenvisionCMSPage = page;
      applyOverrides(page);
      if (slug === 'confirmation' && params.get('application')) setTimeout(function () {
        var root = document.getElementById('dc-root');
        if (!root) return;
        root.querySelectorAll('h1').forEach(function (heading) { if (heading.textContent.includes('reserved') || heading.textContent.includes('booked')) heading.textContent = 'Application received'; });
        root.querySelectorAll('p').forEach(function (paragraph) { if (paragraph.textContent.includes("We've held a seat")) paragraph.textContent = 'Your application has been recorded. Kenvision will confirm availability and send payment instructions before your place is confirmed.'; });
      }, 0);
    })
    .catch(function () {});

  fetch('/api/cms/site-settings', { credentials: 'same-origin' })
    .then(function (response) { return response.ok ? response.json() : null; })
    .then(function (settings) {
      if (!settings) return;
      var root = document.getElementById('dc-root');
      if (!root) return;
      var navigation = root.querySelectorAll('.kv-header .kv-nav a');
      (settings.navigation || []).forEach(function (item, index) {
        var link = navigation[index];
        if (!link) return;
        link.textContent = item.label || link.textContent;
        if (item.url) link.setAttribute('href', item.url);
      });
      if (settings.brandName) {
        var logo = root.querySelector('.kv-header img[alt]');
        if (logo) logo.setAttribute('alt', settings.brandName);
        var footerLogo = root.querySelector('.kv-footer img[alt]');
        if (footerLogo) footerLogo.setAttribute('alt', settings.brandName);
      }
      if (settings.address) root.querySelectorAll('.kv-footer p').forEach(function (node) { if (/Feliz Building|Kahawa Sukari/.test(node.textContent)) node.textContent = settings.address; });
      if (settings.phone) root.querySelectorAll('.kv-footer span').forEach(function (node) { if (/\+254 725 579 251 \(general\)/.test(node.textContent)) node.textContent = settings.phone + ' (general)'; });
      if (settings.trainingPhone) root.querySelectorAll('.kv-footer span').forEach(function (node) { if (/\+254 731 983 371 \(training\)/.test(node.textContent)) node.textContent = settings.trainingPhone + ' (training)'; });
      if (settings.contactEmail) root.querySelectorAll('.kv-footer span').forEach(function (node) { if (node.textContent.trim() === 'info@kenvisiontechniks.com') node.textContent = settings.contactEmail; });
      if (settings.trainingEmail) root.querySelectorAll('.kv-footer span').forEach(function (node) { if (node.textContent.trim() === 'ken_trainers@kenvisiontechniks.com') node.textContent = settings.trainingEmail; });
      if (settings.socialHandle) root.querySelectorAll('.kv-footer span').forEach(function (node) { if (node.textContent.trim() === '@Ken_Trainers') node.textContent = settings.socialHandle; });
      if (settings.copyrightText) root.querySelectorAll('.kv-footer span').forEach(function (node) { if (/© 20\d\d Kenvision Techniks/.test(node.textContent)) node.textContent = settings.copyrightText; });
      var logo = settings.logo && settings.logo.url;
      var footerLogo = settings.logoLight && settings.logoLight.url;
      if (logo) {
        var headerImage = root.querySelector('.kv-header img');
        if (headerImage) headerImage.src = logo;
      }
      if (footerLogo) {
        var footerImage = root.querySelector('.kv-footer img');
        if (footerImage) footerImage.src = footerLogo;
      }
    })
    .catch(function () {});

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  function paintSchedule() {
    if (slug !== 'schedule' || !Array.isArray(window.__kenvisionCMSIntakes) || !window.__kenvisionCMSIntakes.length) return;
    var root = document.getElementById('dc-root');
    var list = root && root.querySelector('.cms-schedule-groups');
    if (!list) return;
    var selected = root.querySelector('button.chip[aria-pressed="true"]');
    var category = selected && selected.textContent.trim();
    var docs = window.__kenvisionCMSIntakes.filter(function (item) {
      return !category || category === 'All disciplines' || (item.category || '').toLowerCase() === category.toLowerCase();
    });
    var groups = {};
    docs.forEach(function (item) {
      var date = new Date(item.startsAt);
      var month = date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
      (groups[month] ||= []).push(item);
    });
    list.innerHTML = Object.keys(groups).map(function (month) {
      var rows = groups[month].map(function (item) {
        var start = new Date(item.startsAt);
        var end = item.endsAt ? new Date(item.endsAt) : null;
        var dates = start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + (end ? '–' + end.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '');
        var title = item.courses && item.courses.length ? item.courses.map(function (course) { return course.title || ''; }).filter(Boolean).join(', ') : item.name;
        var fee = item.fee == null ? 'Contact us' : (item.currency || 'KES') + ' ' + Number(item.fee).toLocaleString('en-KE');
        var days = item.duration || (end ? Math.round((end - start) / 86400000) + 1 + ' days' : 'Duration to be confirmed');
        var seats = item.status === 'full' ? 'Class full' : item.seatLimit ? 'Class of ' + item.seatLimit : 'Registration open';
        var action = item.status === 'open' ? '<a class="btn btn-p" href="/kenvision-make/Intake.html?intake=' + encodeURIComponent(item.id) + '">Apply</a>' : '<span class="btn btn-o" aria-disabled="true">' + esc(item.status === 'full' ? 'Class full' : 'Closed') + '</span>';
        return '<div class="irow"><div style="display:flex;flex-direction:column"><span class="h" style="font-size:22px;font-weight:700;color:#2F3C9A">' + esc(dates) + '</span><span style="color:#5F6582;font-size:14px">' + esc(days) + '</span></div><div><div style="font-weight:600;font-size:17px">' + esc(title) + '</div><div style="color:#5F6582;font-size:14px;margin-top:4px">' + esc(item.category || '') + (item.code ? ' · ' + esc(item.code) : '') + '</div></div><div style="font-size:14px;color:#3B4160">' + esc(item.venue || 'Venue to be confirmed') + '</div><div style="font-size:14px;color:#3B4160">' + esc(seats) + '</div><div style="font-weight:700;font-size:17px">' + esc(fee) + '</div>' + action + '</div>';
      }).join('');
      return '<div style="margin-top:40px"><h2 class="h" style="margin:0 0 16px;font-size:28px">' + esc(month) + '</h2><div style="display:flex;flex-direction:column;gap:12px">' + rows + '</div></div>';
    }).join('');
  }
  if (slug === 'schedule') {
    var root = document.getElementById('dc-root');
    if (root) root.addEventListener('dc:render', paintSchedule);
    fetch('/api/cms/intakes', { credentials: 'same-origin' })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (result) {
        window.__kenvisionCMSIntakes = result && result.docs || [];
        paintSchedule();
      })
      .catch(function () {});
  }

  if (slug === 'intake') {
    var intakeId = params.get('intake');
    if (!intakeId) return;
    fetch('/api/cms/intakes?id=' + encodeURIComponent(intakeId), { credentials: 'same-origin' })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (result) {
        var intake = result && result.docs && result.docs[0];
        var root = document.getElementById('dc-root');
        if (!intake || !root) return;
        window.__kenvisionCMSIntake = intake;
        function set(selector, value) {
          var node = root.querySelector(selector);
          if (node && value != null && String(value).trim()) node.textContent = String(value);
        }
        function date(value, options) {
          return value ? new Date(value).toLocaleDateString('en-GB', options || { day: 'numeric', month: 'short', year: 'numeric' }) : '';
        }
        function dates() {
          var start = date(intake.startsAt, { day: 'numeric', month: 'short', year: 'numeric' });
          var end = date(intake.endsAt, { day: 'numeric', month: 'short', year: 'numeric' });
          return start + (end ? ' – ' + end : '');
        }
        var course = intake.courses && intake.courses[0];
        var title = course && course.title || intake.name;
        set('[data-cms-intake-title]', title);
        set('[data-cms-intake-category]', intake.category);
        set('[data-cms-intake-code]', intake.code ? 'Intake ' + intake.code : 'Training intake');
        set('[data-cms-intake-partner]', intake.partnerLabel);
        set('[data-cms-intake-overview]', intake.overview || course && course.summary);
        set('[data-cms-intake-audience]', [intake.audience, intake.requirements].filter(Boolean).join(' '));
        set('[data-cms-intake-fee]', intake.fee == null ? 'Contact us' : (intake.currency || 'KES') + ' ' + Number(intake.fee).toLocaleString('en-KE'));
        set('[data-cms-intake-dates]', dates());
        set('[data-cms-intake-seats]', intake.seatLimit ? intake.seatLimit + ' trainees' : 'To be confirmed');
        set('[data-cms-intake-deadline]', date(intake.registrationDeadline) || 'While places last');
        if (intake.heroImage && intake.heroImage.url) {
          var hero = root.querySelector('[data-cms-intake-title]') && root.querySelector('[data-cms-intake-title]').closest('section');
          if (hero) hero.style.backgroundImage = 'linear-gradient(90deg,rgba(18,22,58,.94) 0%,rgba(18,22,58,.82) 45%,rgba(18,22,58,.45) 100%),url(' + JSON.stringify(intake.heroImage.url) + ') center/cover no-repeat #12163A';
        }
        var facts = root.querySelector('[data-cms-intake-facts]');
        if (facts) {
          var entries = [
            ['Dates', dates()], ['Hours', intake.hours], ['Duration', intake.duration], ['Venue', intake.venue],
            ['Class size', intake.seatLimit ? intake.seatLimit + ' trainees' : 'To be confirmed']
          ].filter(function (entry) { return entry[1]; });
          facts.replaceChildren.apply(facts, entries.map(function (entry) {
            var box = document.createElement('div');
            var label = document.createElement('div');
            label.textContent = entry[0];
            label.style.cssText = 'font-size:13px;color:rgba(255,255,255,.65);text-transform:uppercase;letter-spacing:.08em;font-weight:600';
            var value = document.createElement('div');
            value.textContent = entry[1];
            value.style.cssText = 'font-size:18px;font-weight:600;margin-top:6px';
            box.append(label, value);
            return box;
          }));
        }
        var plan = root.querySelector('[data-cms-intake-plan]');
        if (plan && intake.dailyPlan && intake.dailyPlan.length) {
          plan.replaceChildren.apply(plan, intake.dailyPlan.map(function (item) {
            var row = document.createElement('div');
            row.style.cssText = 'display:grid;grid-template-columns:140px minmax(0,1fr);gap:20px;padding:16px 0;border-top:1px solid #E3E5EF';
            var dateBox = document.createElement('div');
            var day = document.createElement('div'); day.textContent = item.day || '';
            var dateLabel = document.createElement('div'); dateLabel.textContent = item.dateLabel || '';
            dateLabel.style.cssText = 'color:#5F6582;font-size:14px'; dateBox.append(day, dateLabel);
            var topic = document.createElement('div'); topic.textContent = item.topic || ''; topic.style.lineHeight = '1.6';
            row.append(dateBox, topic); return row;
          }));
        }
        var included = root.querySelector('[data-cms-intake-included]');
        if (included && intake.included && intake.included.length) {
          included.replaceChildren.apply(included, intake.included.map(function (item) {
            var box = document.createElement('div'); box.style.cssText = 'display:flex;gap:12px;align-items:flex-start';
            var check = document.createElement('span'); check.textContent = '✓'; check.style.cssText = 'color:#2F3C9A;font-size:22px;font-weight:700;flex:none';
            var copy = document.createElement('div'); var heading = document.createElement('div'); heading.textContent = item.title || ''; heading.style.fontWeight = '600'; copy.append(heading);
            if (item.description) { var body = document.createElement('div'); body.textContent = item.description; body.style.cssText = 'color:#5F6582;font-size:14px;margin-top:4px;line-height:1.5'; copy.append(body); }
            box.append(check, copy); return box;
          }));
        }
        var policies = root.querySelector('[data-cms-intake-policies]');
        if (policies && intake.bookingPolicies && intake.bookingPolicies.length) {
          policies.replaceChildren.apply(policies, intake.bookingPolicies.map(function (item) { var li = document.createElement('li'); li.textContent = item.policy || ''; return li; }));
        }
        var apply = root.querySelector('[data-cms-intake-apply]');
        if (apply) apply.href = 'Apply.html?intake=' + encodeURIComponent(intake.id);
        document.title = 'Intake: ' + title + ' | Kenvision Techniks';
      })
      .catch(function () {});
  }

  if (slug === 'apply') {
    var applyIntakeId = params.get('intake');
    var applyDraftKey = 'kenvision-application-draft';
    var currentIntake = null;
    if (applyIntakeId) fetch('/api/cms/intakes?id=' + encodeURIComponent(applyIntakeId), { credentials: 'same-origin' })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (result) {
        currentIntake = result && result.docs && result.docs[0];
        if (currentIntake) {
          var course = currentIntake.courses && currentIntake.courses[0];
          var title = course && course.title || currentIntake.name;
          var date = new Date(currentIntake.startsAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
          if (currentIntake.endsAt) date += ' – ' + new Date(currentIntake.endsAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
          document.querySelectorAll('#dc-root *').forEach(function (node) {
            if (node.children.length) return;
            var value = node.textContent.trim();
            if (value === 'Practical ECU Programming & Remapping Skills' || value === 'Practical ECU Programming & Remapping') node.textContent = title;
            else if (value === 'AWEPR/06') node.textContent = currentIntake.code || '';
            else if (value === '16–20 Nov 2026') node.textContent = date;
            else if (value === 'USD 600') node.textContent = currentIntake.fee == null ? 'Contact us' : (currentIntake.currency || 'KES') + ' ' + Number(currentIntake.fee).toLocaleString('en-KE');
          });
        }
      }).catch(function () {});

    function showApplyError(message) {
      var card = document.querySelector('#dc-root .card');
      if (!card) return;
      var error = card.querySelector('[data-application-error]');
      if (!error) { error = document.createElement('div'); error.setAttribute('data-application-error', ''); error.setAttribute('role', 'alert'); error.style.cssText = 'padding:12px 14px;border-radius:8px;background:#FFF1F0;color:#9E2626;font-size:14px'; card.prepend(error); }
      error.textContent = message;
    }
    function readApplication() {
      var card = document.querySelector('#dc-root .card');
      if (!card) return null;
      function value(prefix, kind) {
        var label = Array.from(card.querySelectorAll('label')).find(function (node) { return node.textContent.trim().startsWith(prefix); });
        var control = label && label.querySelector('input,select');
        if (kind === 'checked') return Boolean(control && control.checked);
        return control ? control.value.trim() : '';
      }
      return {
        applicantName: value('Full name'), email: value('Email'), phone: value('Phone'), country: value('Country'),
        organization: value('Organisation'), traineeCount: Number(value('Number of trainees') || 1),
        referralSource: value('How did you hear about us?'), agreedToPolicies: value('I agree', 'checked'),
        intake: applyIntakeId,
      };
    }
    document.addEventListener('click', function (event) {
      if (slug !== 'apply') return;
      var button = event.target.closest('#dc-root button, #dc-root a');
      if (!button) return;
      var label = button.textContent.trim();
      if (/^Continue to payment$/i.test(label)) {
        var draft = readApplication();
        if (!draft || !draft.applicantName || !draft.email || !draft.phone || !draft.agreedToPolicies) {
          event.preventDefault(); event.stopImmediatePropagation();
          showApplyError('Enter your name, email and phone number, then accept the booking policies to continue.');
          return;
        }
        if (!draft.intake) {
          event.preventDefault(); event.stopImmediatePropagation();
          showApplyError('Choose an intake from the training schedule before applying.');
          return;
        }
        sessionStorage.setItem(applyDraftKey, JSON.stringify(draft));
        var error = document.querySelector('[data-application-error]'); if (error) error.remove();
      }
      if (/^(Pay |Reserve my place|I have made the transfer)/i.test(label)) {
        event.preventDefault(); event.stopImmediatePropagation();
        var draft;
        try { draft = JSON.parse(sessionStorage.getItem(applyDraftKey) || 'null'); } catch (_) { draft = null; }
        var methodNode = document.querySelector('#dc-root [role="radiogroup"] [aria-checked="true"]');
        var methodLabel = methodNode && methodNode.textContent.toLowerCase() || '';
        var method = methodLabel.indexOf('paypal') >= 0 ? 'PayPal or card' : methodLabel.indexOf('bank') >= 0 ? 'Bank transfer' : methodLabel.indexOf('cash') >= 0 ? 'Cash at the office' : 'M-Pesa';
        if (!draft) { showApplyError('Your application details have expired. Return to the details step and submit them again.'); return; }
        button.disabled = true;
        button.textContent = 'Saving your application…';
        draft.paymentMethod = method;
        fetch('/api/applications', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(draft) })
          .then(function (response) { return response.json().then(function (data) { if (!response.ok) throw new Error(data.statusMessage || data.message || 'Unable to save your application.'); return data; }); })
          .then(function (application) {
            sessionStorage.removeItem(applyDraftKey);
            var methodKey = method === 'PayPal or card' ? 'paypal' : method === 'Bank transfer' ? 'bank' : method === 'Cash at the office' ? 'cash' : 'mpesa';
            location.href = 'Confirmation.html?status=pending&method=' + methodKey + '&application=' + encodeURIComponent(application.id || '') + '&intake=' + encodeURIComponent(draft.intake);
          })
          .catch(function (error) { button.disabled = false; button.textContent = label; showApplyError(error.message || 'Unable to save your application. Please try again.'); });
      }
    }, true);
  }

  if (slug === 'contact' || slug === 'corporate') {
    document.addEventListener('click', function (event) {
      var button = event.target.closest('#dc-root form button');
      if (!button) return;
      event.preventDefault(); event.stopImmediatePropagation();
      var form = button.closest('form');
      function get(prefix, selector) {
        var label = Array.from(form.querySelectorAll('label')).find(function (node) { return node.textContent.trim().startsWith(prefix); });
        var control = label && label.querySelector('input,select,textarea');
        return control ? control.value.trim() : '';
      }
      var name = get('Name') || get('Your name');
      var email = get('Email');
      var phone = get('Phone');
      var topic = slug === 'corporate' ? 'Corporate training: ' + get('Training needed') : get('What is it about?');
      var detail = get('Message') || get('Details');
      if (slug === 'corporate') detail += (get('Organisation') ? '\nOrganisation: ' + get('Organisation') : '') + (get('Number of staff') ? '\nNumber of staff: ' + get('Number of staff') : '');
      var error = form.querySelector('[data-enquiry-feedback]');
      if (!error) { error = document.createElement('p'); error.setAttribute('data-enquiry-feedback', ''); error.setAttribute('role', 'status'); error.style.cssText = 'grid-column:1/-1;margin:0;font-size:14px'; form.append(error); }
      if (!name || !email || !detail) { error.textContent = 'Enter your name, email and message before sending.'; error.style.color = '#9E2626'; return; }
      button.disabled = true; button.textContent = 'Sending…'; error.textContent = '';
      fetch('/api/enquiries', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: name, email: email, phone: phone, topic: topic, message: detail }) })
        .then(function (response) { return response.json().then(function (data) { if (!response.ok) throw new Error(data.statusMessage || data.message || 'Unable to send your message.'); return data; }); })
        .then(function () { error.textContent = 'Thank you. Your message has been sent to the Kenvision team.'; error.style.color = '#176B37'; form.reset(); button.disabled = false; button.textContent = slug === 'corporate' ? 'Send request' : 'Send message'; })
        .catch(function (failure) { error.textContent = failure.message || 'Unable to send your message.'; error.style.color = '#9E2626'; button.disabled = false; });
    }, true);
  }

  if (slug === 'login') {
    document.addEventListener('click', function (event) {
      var link = event.target.closest('#dc-root a, #dc-root button');
      if (!link || link.textContent.trim() !== 'Sign in') return;
      event.preventDefault(); event.stopImmediatePropagation();
      var root = document.getElementById('dc-root');
      var emailLabel = Array.from(root.querySelectorAll('label')).find(function (node) { return node.textContent.trim().startsWith('Email'); });
      var passwordLabel = Array.from(root.querySelectorAll('label')).find(function (node) { return node.textContent.trim().startsWith('Password'); });
      var email = emailLabel && emailLabel.querySelector('input') && emailLabel.querySelector('input').value.trim();
      var password = passwordLabel && passwordLabel.querySelector('input') && passwordLabel.querySelector('input').value;
      var card = link.closest('.card');
      var feedback = card.querySelector('[data-login-feedback]');
      if (!feedback) { feedback = document.createElement('div'); feedback.setAttribute('data-login-feedback', ''); feedback.setAttribute('role', 'alert'); feedback.style.cssText = 'font-size:14px;color:#9E2626'; link.before(feedback); }
      if (!email || !password) { feedback.textContent = 'Enter your email and password.'; return; }
      link.textContent = 'Signing in…'; link.setAttribute('aria-disabled', 'true'); feedback.textContent = '';
      fetch('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: email, password: password }) })
        .then(function (response) { return response.json().then(function (data) { if (!response.ok) throw new Error(data.statusMessage || 'Email or password is incorrect.'); return data; }); })
        .then(function (data) { location.href = data.user.role === 'student' ? 'Portal-Dashboard.html' : 'Admin-Dashboard.html'; })
        .catch(function (error) { link.textContent = 'Sign in'; link.removeAttribute('aria-disabled'); feedback.textContent = error.message || 'Sign in failed.'; });
    }, true);
  }

  if (slug === 'confirmation' && params.get('application')) {
    var applicationId = params.get('application');
    var pendingRoot = document.getElementById('dc-root');
    if (pendingRoot) {
      pendingRoot.querySelectorAll('h1').forEach(function (heading) { if (heading.textContent.includes('reserved') || heading.textContent.includes('booked')) heading.textContent = 'Application received'; });
      pendingRoot.querySelectorAll('p').forEach(function (paragraph) {
        if (paragraph.textContent.includes("We've held a seat")) paragraph.textContent = 'Your application has been recorded. Kenvision will confirm availability and send payment instructions before your place is confirmed.';
      });
      pendingRoot.querySelectorAll('dt').forEach(function (label) { if (label.textContent.trim() === 'Booking reference') label.textContent = 'Application reference'; });
      pendingRoot.querySelectorAll('dd').forEach(function (value) { if (value.textContent.includes('KVT-BK-2611-0412')) value.textContent = 'KVT-APP-' + applicationId; });
      pendingRoot.querySelectorAll('a.btn-p').forEach(function (link) { if (link.textContent.includes('M-Pesa')) { link.textContent = 'Contact the training team'; link.href = '/kenvision-make/Contact.html'; } });
    }
    var confirmedIntake = params.get('intake');
    if (confirmedIntake) fetch('/api/cms/intakes?id=' + encodeURIComponent(confirmedIntake), { credentials: 'same-origin' })
      .then(function (response) { return response.ok ? response.json() : null; }).then(function (result) {
        var intake = result && result.docs && result.docs[0]; if (!intake || !pendingRoot) return;
        var course = intake.courses && intake.courses[0]; var title = course && course.title || intake.name;
        var start = new Date(intake.startsAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
        var end = intake.endsAt ? new Date(intake.endsAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
        pendingRoot.querySelectorAll('h2,strong,span').forEach(function (node) { if (node.textContent.trim() === 'Practical ECU Programming & Remapping Skills' || node.textContent.trim() === 'Practical ECU Programming & Remapping') node.textContent = title; if (node.textContent.trim() === 'AWEPR/06') node.textContent = intake.code || ''; if (node.textContent.trim() === '16–20 Nov 2026') node.textContent = start + (end ? ' – ' + end : ''); });
      }).catch(function () {});
  }

  var isStudentPortal = /^portal-/.test(slug);
  var isStaffPortal = /^admin-/.test(slug);
  if (isStudentPortal || isStaffPortal) {
    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (session) {
        var user = session && session.user;
        var staffRoles = ['super-admin', 'admin', 'registrar', 'finance', 'student-services'];
        if (!user || (isStudentPortal && user.role !== 'student') || (isStaffPortal && staffRoles.indexOf(user.role) < 0)) {
          location.replace('Login.html'); return;
        }
        var root = document.getElementById('dc-root');
        var account = root.querySelector('.kd-user');
        if (account) {
          var name = user.student && user.student.fullName || user.name || user.email;
          var strong = account.querySelector('strong'); if (strong) strong.textContent = name;
          var avatar = account.querySelector('.kd-av'); if (avatar) avatar.textContent = name.split(/\s+/).map(function (part) { return part[0] || ''; }).join('').slice(0, 2).toUpperCase();
          var logout = account.querySelector('a[aria-label="Account menu"]'); if (logout) logout.href = '#logout';
          account.addEventListener('click', function (event) {
            var link = event.target.closest('a[aria-label="Account menu"]'); if (!link) return;
            event.preventDefault(); fetch('/api/auth/logout', { method: 'POST' }).finally(function () { location.href = 'Login.html'; });
          }, true);
        }
        if (isStudentPortal && user.role === 'student') {
          fetch('/api/portal/data', { credentials: 'same-origin' }).then(function (response) { return response.ok ? response.json() : null; }).then(function (data) {
            if (!data || !data.student) return;
            var student = data.student;
            if (account) { var accountName = account.querySelector('strong'); if (accountName) accountName.textContent = student.fullName; }
            root.querySelectorAll('h1').forEach(function (heading) { if (/Welcome back,/.test(heading.textContent)) heading.textContent = 'Welcome back, ' + student.fullName.split(' ')[0]; });
            if (slug === 'portal-dashboard' && !(data.enrollments || []).length) {
              var dashboard = root.querySelector('main');
              if (dashboard) {
                var notice = document.createElement('section'); notice.className = 'card'; notice.style.marginTop = '24px';
                var heading = document.createElement('h2'); heading.textContent = 'Your student portal is ready'; heading.className = 'h'; heading.style.fontSize = '24px';
                var message = document.createElement('p'); message.textContent = 'No course bookings are linked to your account yet. Browse the training schedule or contact the training team for help.';
                var link = document.createElement('a'); link.href = '/kenvision-make/Schedule.html'; link.className = 'btn btn-p'; link.textContent = 'Browse the schedule';
                notice.replaceChildren(heading, message, link); dashboard.replaceChildren(dashboard.querySelector('.kd-head'), notice);
              }
            }
            if (slug === 'portal-classes') {
              var enrollment = (data.enrollments || [])[0];
              var classTitle = enrollment && enrollment.intake && enrollment.intake.courses && enrollment.intake.courses[0] && enrollment.intake.courses[0].title;
              if (classTitle) root.querySelectorAll('h2').forEach(function (heading) { if (/Practical ECU|Biometric Access/.test(heading.textContent)) heading.textContent = classTitle; });
              else if (!enrollment) {
                var classesMain = root.querySelector('main'); var classCard = classesMain && classesMain.querySelector('section.card');
                if (classCard) { var emptyClass = document.createElement('section'); emptyClass.className = 'card'; emptyClass.textContent = 'You do not have an active class booking yet. Choose an intake from the training schedule to get started.'; classCard.replaceWith(emptyClass); }
              }
            }
            if (slug === 'portal-payments') {
              var tbody = root.querySelector('tbody');
              if (tbody) tbody.replaceChildren.apply(tbody, data.payments.map(function (payment) {
                var row = document.createElement('tr');
                [new Date(payment.paidAt || payment.createdAt).toLocaleDateString('en-GB'), payment.intake && payment.intake.name || 'Training', payment.method || '—', payment.reference, (payment.currency || 'KES') + ' ' + Number(payment.amount || 0).toLocaleString('en-KE'), payment.status].forEach(function (value) { var cell = document.createElement('td'); cell.textContent = value; row.append(cell); });
                return row;
              }));
            }
            if (slug === 'portal-certificates') {
              var certificate = data.certificates[0];
              if (certificate) {
                root.querySelectorAll('.h').forEach(function (heading) { if (heading.textContent.trim() === 'Amina Odhiambo') heading.textContent = student.fullName; });
                root.querySelectorAll('strong').forEach(function (node) { if (node.textContent.indexOf('Biometric Access Control') >= 0) node.textContent = certificate.course && certificate.course.title || node.textContent; });
                root.querySelectorAll('code').forEach(function (node) { if (node.textContent.indexOf('KVT-') === 0) node.textContent = certificate.code; });
              } else {
                var main = root.querySelector('main');
                var card = main && main.querySelector('section.card');
                if (card) { var empty = document.createElement('div'); empty.className = 'card'; var note = document.createElement('p'); note.textContent = 'Certificates will appear here after you complete a course and Kenvision issues your certificate.'; empty.append(note); card.replaceWith(empty); }
              }
            }
            if (slug === 'portal-resources') {
              var main = root.querySelector('main');
              if (main) {
                var resources = data.resources || [];
                var resourceSections = Array.from(main.querySelectorAll(':scope > section.card'));
                if (resources.length) {
                  resourceSections.forEach(function (section, index) {
                    var resource = resources[index];
                    if (!resource) { section.remove(); return; }
                    var heading = section.querySelector('h2'); if (heading && resource.course) heading.textContent = resource.course.title;
                    var rows = section.querySelectorAll('a.btn');
                    rows.forEach(function (link, rowIndex) { var item = resources[index + rowIndex]; if (item && (item.file && item.file.url || item.externalUrl)) link.href = item.file && item.file.url || item.externalUrl; });
                  });
                } else {
                  resourceSections.forEach(function (section) { section.remove(); });
                  var empty = document.createElement('section'); empty.className = 'card'; empty.textContent = 'Your trainers have not shared course materials yet.'; main.append(empty);
                }
              }
            }
            if (slug === 'portal-dashboard') {
              var announcementsTitle = Array.from(root.querySelectorAll('h2')).find(function (node) { return node.textContent.trim() === 'Announcements'; });
              var announcementCard = announcementsTitle && announcementsTitle.closest('.card');
              if (announcementCard && data.announcements) {
                var list = announcementCard.querySelector('div[style*="flex-direction:column"]');
                if (list) {
                  list.replaceChildren.apply(list, data.announcements.map(function (item) {
                    var row = document.createElement('div'); row.className = 'li'; row.style.alignItems = 'flex-start';
                    var copy = document.createElement('div'); var title = document.createElement('strong'); title.textContent = item.title; var body = document.createElement('div'); body.textContent = item.message; body.style.cssText = 'color:#5F6582;font-size:14px;margin-top:4px'; copy.append(title, body); row.append(copy); return row;
                  }));
                }
              }
            }
          }).catch(function () {});
        }
      })
      .catch(function () { location.replace('Login.html'); });
  }
})();
