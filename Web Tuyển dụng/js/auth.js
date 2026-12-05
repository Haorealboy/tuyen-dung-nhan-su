// Điền Client ID OAuth 2.0 của ứng dụng web trong Google Cloud Console.
const GOOGLE_CLIENT_ID = '376559101576-aqagsu7761m1dccs34or1j45u7cjj0ks.apps.googleusercontent.com';

(function () {
	'use strict';

	const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
	const googleScriptUrl = 'https://accounts.google.com/gsi/client';
	const roleLabels = {
		admin: 'Quản trị viên',
		employer: 'Nhà tuyển dụng',
		candidate: 'Ứng viên'
	};

	function getUsers() {
		const users = window.Store.get('users', []);
		return Array.isArray(users) ? users : [];
	}

	function setFieldError(form, fieldName, message) {
		const field = form.elements.namedItem(fieldName);
		const error = form.querySelector(`#${field.id}-error`);

		field.setAttribute('aria-invalid', String(Boolean(message)));
		error.textContent = message;
		return !message;
	}

	function setFormStatus(element, message, type = 'error') {
		element.textContent = message;
		element.dataset.type = type;
	}

	function validateEmail(email) {
		if (!email) return 'Vui lòng nhập email.';
		if (!emailPattern.test(email)) return 'Email chưa đúng định dạng.';
		return '';
	}

	function validateLoginField(form, fieldName) {
		const field = form.elements.namedItem(fieldName);
		const value = field.value.trim();
		let message = '';

		if (fieldName === 'email') message = validateEmail(value);
		if (fieldName === 'password' && !field.value) message = 'Vui lòng nhập mật khẩu.';

		return setFieldError(form, fieldName, message);
	}

	function validateRegisterField(form, fieldName) {
		const field = form.elements.namedItem(fieldName);
		const value = field.value.trim();
		let message = '';

		if (fieldName === 'name' && !value) message = 'Vui lòng nhập họ và tên.';
		if (fieldName === 'email') {
			message = validateEmail(value);
			if (!message && getUsers().some((user) => user.email.toLowerCase() === value.toLowerCase())) {
				message = 'Email này đã được đăng ký.';
			}
		}
		if (fieldName === 'role' && !['candidate', 'employer'].includes(value)) {
			message = 'Vui lòng chọn vai trò.';
		}
		if (fieldName === 'companyName' && form.elements.namedItem('role').value === 'employer' && !value) {
			message = 'Vui lòng nhập tên công ty.';
		}
		if (fieldName === 'password') {
			if (!field.value) message = 'Vui lòng nhập mật khẩu.';
			else if (field.value.length < 6) message = 'Mật khẩu phải có ít nhất 6 ký tự.';
		}
		if (fieldName === 'confirmPassword') {
			if (!field.value) message = 'Vui lòng xác nhận mật khẩu.';
			else if (field.value !== form.elements.namedItem('password').value) message = 'Mật khẩu xác nhận chưa khớp.';
		}

		return setFieldError(form, fieldName, message);
	}

	function bindLiveValidation(form, validateField) {
		form.querySelectorAll('input, select').forEach((field) => {
			const validate = () => validateField(form, field.name);
			field.addEventListener('input', () => {
				validate();
				if (field.name === 'password' && form.elements.namedItem('confirmPassword')) {
					validateField(form, 'confirmPassword');
				}
			});
			field.addEventListener('change', validate);
			field.addEventListener('blur', validate);
		});
	}

	function createSession(user) {
		const session = {
			id: user.id,
			name: user.name,
			email: user.email,
			role: user.role,
			roleLabel: roleLabels[user.role] || user.roleLabel
		};

		if (user.companyId) session.companyId = user.companyId;
		if (user.provider) session.provider = user.provider;
		if (user.picture) session.picture = user.picture;
		return session;
	}

	function getDashboardPath(role) {
		if (role === 'admin') return 'admin.html';
		if (role === 'employer') return 'employer.html';
		return 'profile.html';
	}

	// Tải thư viện GIS khi có Client ID để không tải thêm script ở trang khác.
	function loadGoogleIdentityServices() {
		if (window.google?.accounts?.id) return Promise.resolve();

		return new Promise((resolve, reject) => {
			const script = document.createElement('script');
			script.src = googleScriptUrl;
			script.async = true;
			script.defer = true;
			script.onload = () => window.google?.accounts?.id ? resolve() : reject(new Error('GIS chưa sẵn sàng.'));
			script.onerror = () => reject(new Error('Không tải được Google Identity Services.'));
			document.head.append(script);
		});
	}

	// Đọc payload JWT để lấy thông tin hồ sơ; phía trình duyệt không xác minh được chữ ký token.
	function decodeGoogleToken(token) {
		const payloadPart = token.split('.')[1];
		if (!payloadPart) throw new Error('Token Google không hợp lệ.');

		const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
		const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
		const binaryPayload = window.atob(paddedBase64);
		const payloadBytes = Uint8Array.from(binaryPayload, (character) => character.charCodeAt(0));
		return JSON.parse(new TextDecoder().decode(payloadBytes));
	}

	// Kiểm tra các claim cơ bản trước khi dùng hồ sơ từ Google cho bản demo không backend.
	function validateGoogleProfile(profile) {
		const validIssuer = ['accounts.google.com', 'https://accounts.google.com'].includes(profile.iss);
		const validAudience = profile.aud === GOOGLE_CLIENT_ID;
		const validExpiry = Number(profile.exp) * 1000 > Date.now();
		const verifiedEmail = profile.email_verified === true || profile.email_verified === 'true';

		if (!validIssuer || !validAudience || !validExpiry || !verifiedEmail || !profile.sub || !emailPattern.test(profile.email || '')) {
			throw new Error('Không thể xác thực thông tin tài khoản Google.');
		}
	}

	// Tìm tài khoản theo email đã xác minh hoặc tạo tài khoản ứng viên mới từ hồ sơ Google.
	function saveGoogleAccount(profile) {
		const users = getUsers();
		const email = profile.email.trim().toLowerCase();
		const existingIndex = users.findIndex((user) => user.email.toLowerCase() === email);
		let user;

		if (existingIndex >= 0) {
			if (users[existingIndex].locked) throw new Error('Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.');
			user = {
				...users[existingIndex],
				name: profile.name || users[existingIndex].name,
				picture: profile.picture || users[existingIndex].picture,
				provider: users[existingIndex].provider || 'google'
			};
			users[existingIndex] = user;
		} else {
			user = {
				id: `google-${profile.sub}`,
				name: profile.name || profile.given_name || email.split('@')[0],
				email,
				role: 'candidate',
				roleLabel: roleLabels.candidate,
				provider: 'google',
				picture: profile.picture || '',
				createdAt: new Date().toISOString()
			};
			users.push(user);
		}

		if (!window.Store.set('users', users)) throw new Error('Không thể lưu tài khoản Google vào trình duyệt.');
		if (!window.Store.set('currentUser', createSession(user))) throw new Error('Không thể lưu phiên đăng nhập.');
		return user;
	}

	// Nhận credential do GIS trả về, giải mã hồ sơ, cập nhật Store rồi chuyển theo vai trò.
	function handleGoogleCredential(response) {
		const status = document.querySelector('#login-google-status, #register-google-status');
		try {
			const profile = decodeGoogleToken(response.credential);
			validateGoogleProfile(profile);
			const user = saveGoogleAccount(profile);
			window.showToast('Đăng nhập bằng Google thành công.', 'success');
			window.location.assign(getDashboardPath(user.role));
		} catch (error) {
			status.textContent = error.message || 'Đăng nhập Google thất bại. Vui lòng thử lại.';
			console.error('Google Identity Services:', error);
		}
	}

	// Hiển thị nút GIS chính thức; nếu chưa điền Client ID thì hướng dẫn cấu hình ngay bên dưới.
	function initializeGoogleButtons() {
		const containers = [...document.querySelectorAll('[data-google-button]')];
		if (!containers.length) return;

		const statuses = containers.map((container) => container.nextElementSibling);
		if (!GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID.startsWith('YOUR_')) {
			statuses.forEach((status) => {
				status.textContent = 'Điền GOOGLE_CLIENT_ID ở đầu js/auth.js để bật đăng nhập Google.';
			});
			return;
		}

		loadGoogleIdentityServices().then(() => {
			window.google.accounts.id.initialize({
				client_id: GOOGLE_CLIENT_ID,
				callback: handleGoogleCredential
			});
			containers.forEach((container) => {
				window.google.accounts.id.renderButton(container, {
					theme: 'outline',
					size: 'large',
					text: 'continue_with',
					shape: 'rectangular',
					logo_alignment: 'left',
					width: Math.min(400, Math.floor(container.getBoundingClientRect().width)),
					locale: 'vi'
				});
			});
		}).catch((error) => {
			statuses.forEach((status) => {
				status.textContent = 'Không tải được đăng nhập Google. Hãy kiểm tra kết nối mạng và cấu hình Client ID.';
			});
			console.error('Google Identity Services:', error);
		});
	}

	function initializeLoginForm() {
		const form = document.querySelector('#login-form');
		if (!form) return;

		const status = document.querySelector('#login-status');
		const reason = new URLSearchParams(window.location.search).get('reason');
		if (reason === 'role') setFormStatus(status, 'Tài khoản hiện tại không có quyền truy cập trang đó. Hãy đăng nhập bằng đúng vai trò.');
		if (reason === 'auth') setFormStatus(status, 'Vui lòng đăng nhập để tiếp tục.');
		if (reason === 'locked') setFormStatus(status, 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.');

		bindLiveValidation(form, validateLoginField);
		form.addEventListener('submit', (event) => {
			event.preventDefault();
			const validEmail = validateLoginField(form, 'email');
			const validPassword = validateLoginField(form, 'password');
			if (!validEmail || !validPassword) return;

			const email = form.elements.namedItem('email').value.trim().toLowerCase();
			const password = form.elements.namedItem('password').value;
			const user = getUsers().find((account) => account.email.toLowerCase() === email && account.password === password);

			if (!user) {
				setFieldError(form, 'password', 'Email hoặc mật khẩu không chính xác.');
				return;
			}
			if (user.locked) {
				setFieldError(form, 'password', 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.');
				return;
			}

			if (!window.Store.set('currentUser', createSession(user))) {
				setFormStatus(status, 'Không thể lưu phiên đăng nhập. Hãy kiểm tra bộ nhớ trình duyệt và thử lại.');
				return;
			}

			window.showToast('Đăng nhập thành công.', 'success');
			window.location.assign(getDashboardPath(user.role));
		});
	}

	function initializeRegisterForm() {
		const form = document.querySelector('#register-form');
		if (!form) return;

		const status = document.querySelector('#register-status');
		const roleField = form.elements.namedItem('role');
		const companyNameField = form.elements.namedItem('companyName');
		const companyGroup = document.querySelector('#register-company-group');
		const syncCompanyField = () => {
			const isEmployer = roleField.value === 'employer';
			companyGroup.hidden = !isEmployer;
			companyNameField.required = isEmployer;
			if (!isEmployer) {
				companyNameField.value = '';
				setFieldError(form, 'companyName', '');
			}
		};

		roleField.addEventListener('change', syncCompanyField);
		syncCompanyField();
		bindLiveValidation(form, validateRegisterField);
		form.addEventListener('submit', (event) => {
			event.preventDefault();
			const fields = ['name', 'email', 'role', 'companyName', 'password', 'confirmPassword'];
			const isValid = fields.map((fieldName) => validateRegisterField(form, fieldName)).every(Boolean);
			if (!isValid) return;

			const users = getUsers();
			const email = form.elements.namedItem('email').value.trim().toLowerCase();
			if (users.some((user) => user.email.toLowerCase() === email)) {
				validateRegisterField(form, 'email');
				return;
			}

			const role = form.elements.namedItem('role').value;
			const user = {
				id: `user-${Date.now()}`,
				name: form.elements.namedItem('name').value.trim(),
				email,
				password: form.elements.namedItem('password').value,
				role,
				roleLabel: roleLabels[role],
				createdAt: new Date().toISOString()
			};
			if (role === 'employer') user.companyName = companyNameField.value.trim();

			let companies = window.Store.get('companies', []);
			companies = Array.isArray(companies) ? companies : [];
			if (role === 'employer') {
				const companyId = `company-${user.id}`;
				const initials = user.companyName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase('vi');
				const company = {
					id: companyId,
					ownerId: user.id,
					name: user.companyName,
					initials,
					location: '',
					industry: 'Đang cập nhật'
				};
				if (!window.Store.set('companies', [...companies, company])) {
					setFormStatus(status, 'Không thể lưu thông tin công ty. Vui lòng thử lại.');
					return;
				}
				user.companyId = companyId;
			}

			if (!window.Store.set('users', [...users, user])) {
				if (role === 'employer') window.Store.set('companies', companies);
				setFormStatus(status, 'Không thể lưu tài khoản. Hãy kiểm tra bộ nhớ trình duyệt và thử lại.');
				return;
			}
			if (!window.Store.set('currentUser', createSession(user))) {
				setFormStatus(status, 'Tài khoản đã tạo. Vui lòng đăng nhập để tiếp tục.', 'success');
				return;
			}

			window.showToast('Tạo tài khoản thành công.', 'success');
			window.location.assign(getDashboardPath(role));
		});
	}

	function requireRole(role) {
		const user = window.Store.get('currentUser');
		if (user) {
			const account = getUsers().find((item) => item.id === user.id);
			if (account?.locked) {
				window.Store.remove('currentUser');
				window.location.replace('login.html?reason=locked');
				return false;
			}
			if (user.role === role) return true;
		}

		const reason = user ? 'role' : 'auth';
		window.location.replace(`login.html?reason=${reason}`);
		return false;
	}

	function initializeAuth() {
		const protectedPage = document.querySelector('[data-required-role]');
		if (protectedPage && !requireRole(protectedPage.dataset.requiredRole)) return;

		initializeLoginForm();
		initializeRegisterForm();
		initializeGoogleButtons();
	}

	window.Auth = { requireRole, handleGoogleCredential };
	document.addEventListener('DOMContentLoaded', initializeAuth);
})();