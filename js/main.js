(function () {
	'use strict';

	const RESUME_DATABASE = 'jobhub-resume-files';
	const RESUME_STORE = 'resumes';
	const MAX_RESUME_SIZE = 15 * 1024 * 1024;

	// Mã hóa nội dung lấy từ localStorage trước khi đưa vào HTML.
	function escapeHTML(value) {
		return String(value ?? '').replace(/[&<>"']/g, (character) => ({
			'&': '&amp;',
			'<': '&lt;',
			'>': '&gt;',
			'"': '&quot;',
			"'": '&#39;'
		})[character]);
	}

	// Khởi tạo IndexedDB một lần để lưu Blob CV riêng với dữ liệu JSON trong localStorage.
	function openResumeDatabase() {
		if (!window.indexedDB) return Promise.reject(new Error('Trình duyệt không hỗ trợ IndexedDB.'));

		return new Promise((resolve, reject) => {
			const request = window.indexedDB.open(RESUME_DATABASE, 1);
			request.onupgradeneeded = () => {
				const database = request.result;
				if (!database.objectStoreNames.contains(RESUME_STORE)) {
					database.createObjectStore(RESUME_STORE, { keyPath: 'applicationId' });
				}
			};
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => reject(request.error || new Error('Không thể mở kho CV.'));
		});
	}

	function saveResumeFile(applicationId, file) {
		return openResumeDatabase().then((database) => new Promise((resolve, reject) => {
			const transaction = database.transaction(RESUME_STORE, 'readwrite');
			transaction.objectStore(RESUME_STORE).put({
				applicationId,
				fileName: file.name,
				fileType: file.type || '',
				fileBlob: file,
				savedAt: new Date().toISOString()
			});
			transaction.oncomplete = () => {
				database.close();
				resolve(true);
			};
			transaction.onerror = () => {
				database.close();
				reject(transaction.error || new Error('Không thể lưu CV.'));
			};
			transaction.onabort = () => {
				database.close();
				reject(transaction.error || new Error('Không thể lưu CV.'));
			};
		}));
	}

	function getResumeFile(applicationId) {
		return openResumeDatabase().then((database) => new Promise((resolve, reject) => {
			const transaction = database.transaction(RESUME_STORE, 'readonly');
			const request = transaction.objectStore(RESUME_STORE).get(applicationId);
			request.onsuccess = () => resolve(request.result || null);
			request.onerror = () => reject(request.error || new Error('Không thể đọc CV.'));
			transaction.oncomplete = () => database.close();
			transaction.onerror = () => {
				database.close();
				reject(transaction.error || new Error('Không thể đọc CV.'));
			};
		}));
	}

	function deleteResumeFile(applicationId) {
		return openResumeDatabase().then((database) => new Promise((resolve, reject) => {
			const transaction = database.transaction(RESUME_STORE, 'readwrite');
			transaction.objectStore(RESUME_STORE).delete(applicationId);
			transaction.oncomplete = () => {
				database.close();
				resolve(true);
			};
			transaction.onerror = () => {
				database.close();
				reject(transaction.error || new Error('Không thể xóa CV.'));
			};
		}));
	}

	function getCurrentUser() {
		const user = window.Store.get('currentUser');
		return user && typeof user === 'object' ? user : null;
	}

	// Tin cũ chưa có trạng thái được xem là đã duyệt để tương thích dữ liệu hiện có.
	function isPublicJob(job) {
		return !job.status || job.status === 'approved' || job.status === 'active';
	}

	function getNavigationItems(user) {
		const items = [
			{ label: 'Trang chủ', href: 'index.html' },
			{ label: 'Việc làm', href: 'jobs.html' }
		];

		if (user?.role === 'candidate') items.push({ label: 'Hồ sơ của tôi', href: 'profile.html' });
		if (user?.role === 'employer') items.push({ label: 'Kênh tuyển dụng', href: 'employer.html' });
		if (user?.role === 'admin') items.push({ label: 'Quản trị', href: 'admin.html' });

		return items;
	}

	function renderNavbar() {
		const user = getCurrentUser();
		const currentPage = window.location.pathname.split('/').pop() || 'index.html';
		const navigationItems = getNavigationItems(user);
		const navigation = navigationItems.map((item) => {
			const current = item.href === currentPage ? ' aria-current="page"' : '';
			return `<a href="${item.href}"${current}>${item.label}</a>`;
		}).join('');
		const accountActions = user
			? `<span class="nav-user-profile">${renderUserAvatar(user)}<span class="nav-user" title="${escapeHTML(user.roleLabel || 'Tài khoản')}">${escapeHTML(user.name || user.email || 'Tài khoản')}</span></span><button class="button button--outline" id="logout-button" type="button">Đăng xuất</button>`
			: '<a class="button button--outline" href="login.html">Đăng nhập</a><a class="button button--primary" href="register.html">Đăng ký</a>';

		return `<header class="site-header"><div class="container navbar"><a class="brand" href="index.html" aria-label="JobHub - Trang chủ"><span class="brand-mark" aria-hidden="true">J</span><span>JobHub</span></a><nav class="nav-links" aria-label="Điều hướng chính">${navigation}</nav><div class="nav-actions">${accountActions}</div></div></header>`;
	}

	function renderUserAvatar(user) {
		if (user.picture) {
			try {
				const pictureUrl = new URL(user.picture);
				if (pictureUrl.protocol === 'https:') {
					return `<img class="nav-avatar" src="${escapeHTML(pictureUrl.href)}" alt="" referrerpolicy="no-referrer">`;
				}
			} catch {
				return `<span class="nav-avatar-fallback" aria-hidden="true">${escapeHTML((user.name || 'U').slice(0, 1).toLocaleUpperCase('vi'))}</span>`;
			}
		}

		return `<span class="nav-avatar-fallback" aria-hidden="true">${escapeHTML((user.name || user.email || 'U').slice(0, 1).toLocaleUpperCase('vi'))}</span>`;
	}

	function renderFooter() {
		return `<footer class="site-footer"><div class="container footer-content"><div class="footer-column"><a class="brand" href="index.html"><span class="brand-mark" aria-hidden="true">J</span><span>JobHub</span></a><p class="footer-intro">Kết nối ứng viên với những cơ hội nghề nghiệp phù hợp trên khắp Việt Nam.</p></div><div class="footer-column"><h2>Dành cho ứng viên</h2><div class="footer-links"><a href="jobs.html">Tìm việc làm</a><a href="profile.html">Hồ sơ cá nhân</a><a href="register.html">Tạo tài khoản</a></div></div><div class="footer-column"><h2>Dành cho doanh nghiệp</h2><div class="footer-links"><a href="employer.html">Kênh tuyển dụng</a><a href="login.html">Đăng nhập</a><a href="register.html">Đăng ký nhà tuyển dụng</a></div></div></div><div class="footer-bottom">© 2026 JobHub. Nền tảng kết nối việc làm và ứng viên.</div></footer>`;
	}

	function initializeSupportContact() {
		const widget = document.createElement('div');
		const subject = encodeURIComponent('Yêu cầu hỗ trợ JobHub');
		const body = encodeURIComponent('Xin chào JobHub,\n\nTôi cần hỗ trợ về:\n\n');
		const emailLink = `mailto:dauhao853@gmail.com?subject=${subject}&body=${body}`;
		const hotlineLink = 'tel:+84989955482';
		const zaloLink = 'https://zalo.me/0989955482';
		widget.className = 'support-contact';
		widget.innerHTML = `
			<section class="support-contact__panel" id="support-contact-panel" aria-label="Liên hệ hỗ trợ" hidden>
				<header class="support-contact__header">
					<div class="support-contact__heading">
						<span class="support-contact__header-icon" aria-hidden="true">✉</span>
						<div><strong>Liên hệ với chúng tôi</strong><span>Hotline · Zalo · Email</span></div>
					</div>
					<button class="support-contact__close" type="button" aria-label="Đóng bảng liên hệ">×</button>
				</header>
				<div class="support-contact__content">
					<p>Chọn cách liên hệ phù hợp, chúng tôi sẵn sàng hỗ trợ bạn.</p>
					<a class="support-contact__channel" href="${hotlineLink}">
						<span class="support-contact__channel-icon support-contact__channel-icon--hotline" aria-hidden="true">☎</span>
						<span><strong>Hotline</strong><small>0989 955 482 · Gọi để được tư vấn</small></span>
						<span class="support-contact__channel-arrow" aria-hidden="true">↗</span>
					</a>
					<a class="support-contact__channel" href="${zaloLink}" target="_blank" rel="noopener noreferrer">
						<span class="support-contact__channel-icon support-contact__channel-icon--zalo" aria-hidden="true">Z</span>
						<span><strong>Zalo</strong><small>Nhắn tin với chúng tôi ngay</small></span>
						<span class="support-contact__channel-arrow" aria-hidden="true">↗</span>
					</a>
					<a class="support-contact__channel" href="${emailLink}">
						<span class="support-contact__channel-icon support-contact__channel-icon--email" aria-hidden="true">✉</span>
						<span><strong>Email</strong><small>dauhao853@gmail.com</small></span>
						<span class="support-contact__channel-arrow" aria-hidden="true">↗</span>
					</a>
					<p class="support-contact__note">Email sẽ mở ứng dụng thư; Hotline và Zalo sẽ mở ứng dụng liên hệ tương ứng.</p>
				</div>
			</section>
			<button class="support-contact__toggle" type="button" aria-expanded="false" aria-controls="support-contact-panel" aria-label="Mở bảng liên hệ">
				<span aria-hidden="true">✉</span>
			</button>`;
		document.body.append(widget);

		const panel = widget.querySelector('.support-contact__panel');
		const toggle = widget.querySelector('.support-contact__toggle');
		const closeButton = widget.querySelector('.support-contact__close');
		const setOpen = (open) => {
			panel.hidden = !open;
			toggle.setAttribute('aria-expanded', String(open));
			toggle.setAttribute('aria-label', open ? 'Đóng bảng liên hệ' : 'Mở bảng liên hệ');
			toggle.firstElementChild.textContent = open ? '×' : '✉';
			if (open) closeButton.focus();
			else toggle.focus();
		};

		toggle.addEventListener('click', () => setOpen(panel.hidden));
		closeButton.addEventListener('click', () => setOpen(false));
		widget.addEventListener('keydown', (event) => {
			if (event.key === 'Escape' && !panel.hidden) setOpen(false);
		});
	}

	function getCompanyLogoUrl(company) {
		const logoUrl = String(company?.logoUrl || '').trim();
		if (/^images\/[A-Za-z0-9._-]+\.(?:png|jpe?g|webp|svg)$/i.test(logoUrl)) return logoUrl;
		const url = safeExternalUrl(logoUrl);
		return url && new URL(url).protocol === 'https:' ? url : '';
	}

	function renderCompanyLogo(company) {
		const name = company?.name || 'Doanh nghiệp';
		const initials = company?.initials || name.slice(0, 2).toLocaleUpperCase('vi');
		const logoUrl = getCompanyLogoUrl(company);
		if (!logoUrl) return `<span class="company-logo" aria-hidden="true">${escapeHTML(initials)}</span>`;
		return `<img class="company-logo company-logo-image" src="${escapeHTML(logoUrl)}" alt="Logo ${escapeHTML(name)}" data-initials="${escapeHTML(initials)}" loading="lazy">`;
	}

	function renderJobCard(job, companiesById) {
		const company = companiesById.get(job.companyId);
		const companyName = company ? company.name : 'Nhà tuyển dụng';
		const postedDate = new Date(`${job.postedAt}T00:00:00`);
		const dateLabel = Number.isNaN(postedDate.getTime())
			? ''
			: new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(postedDate);

		return `<article class="job-card"><div class="job-card__company">${renderCompanyLogo(company)}<div><h3 class="job-card__title"><a href="job-detail.html?id=${encodeURIComponent(job.id)}">${escapeHTML(job.title)}</a></h3><p class="job-card__company-name">${escapeHTML(companyName)}</p></div></div><div class="job-card__tags"><span class="badge badge--primary">${escapeHTML(job.type)}</span>${job.featured ? '<span class="badge badge--accent">Nổi bật</span>' : ''}</div><div class="job-card__footer"><span class="job-card__salary">${escapeHTML(job.salary)}</span><span class="job-card__meta">${escapeHTML(job.location)}${dateLabel ? ` · ${dateLabel}` : ''}</span></div></article>`;
	}

	function renderHomePage() {
		const jobs = window.Store.get('jobs', []);
		const companies = window.Store.get('companies', []);
		const companyList = Array.isArray(companies) ? companies : [];
		const jobList = Array.isArray(jobs) ? jobs.filter(isPublicJob) : [];
		const companiesById = new Map(companyList.map((company) => [company.id, company]));
		const recentJobs = [...jobList].sort((first, second) => {
			return new Date(second.postedAt) - new Date(first.postedAt);
		}).slice(0, 6);
		const categoryCounts = new Map();

		jobList.forEach((job) => {
			if (job.category) categoryCounts.set(job.category, (categoryCounts.get(job.category) || 0) + 1);
		});

		const categories = [...categoryCounts.entries()]
			.sort((first, second) => second[1] - first[1] || first[0].localeCompare(second[0], 'vi'))
			.slice(0, 6);
		const companyJobCounts = new Map();

		jobList.forEach((job) => {
			companyJobCounts.set(job.companyId, (companyJobCounts.get(job.companyId) || 0) + 1);
		});

		const featuredCompanies = companyList
			.map((company) => ({ ...company, jobCount: companyJobCounts.get(company.id) || 0 }))
			.sort((first, second) => second.jobCount - first.jobCount || first.name.localeCompare(second.name, 'vi'))
			.slice(0, 4);
		const jobListElement = document.querySelector('#recent-job-list');
		const categoryListElement = document.querySelector('#category-list');
		const companyListElement = document.querySelector('#featured-company-list');

		document.querySelector('#home-job-count').textContent = String(jobList.length);
		document.querySelector('#home-company-count').textContent = String(companyList.length);
		jobListElement.innerHTML = recentJobs.length
			? recentJobs.map((job) => renderJobCard(job, companiesById)).join('')
			: '<div class="empty-state"><span class="empty-state__icon" aria-hidden="true">⌕</span><h2>Chưa có việc làm</h2><p>Các tin tuyển dụng mới sẽ xuất hiện tại đây.</p></div>';
		categoryListElement.innerHTML = categories.length
			? categories.map(([category, count]) => `<a class="category-card" href="jobs.html?category=${encodeURIComponent(category)}"><span class="category-card__mark" aria-hidden="true">${escapeHTML(category.slice(0, 2).toLocaleUpperCase('vi'))}</span><span class="category-card__name">${escapeHTML(category)}</span><span class="category-card__count">${count} vị trí <span aria-hidden="true">→</span></span></a>`).join('')
			: '<div class="empty-state"><h2>Chưa có ngành nghề</h2><p>Ngành nghề sẽ được tổng hợp từ các tin tuyển dụng.</p></div>';
		companyListElement.innerHTML = featuredCompanies.length
			? featuredCompanies.map((company) => `<a class="company-card" href="jobs.html?company=${encodeURIComponent(company.id)}"><span class="company-logo" aria-hidden="true">${escapeHTML(company.initials || company.name.slice(0, 2))}</span><span class="company-card__info"><strong>${escapeHTML(company.name)}</strong><span>${escapeHTML(company.industry || 'Nhà tuyển dụng')}</span></span><span class="company-card__count">${company.jobCount} vị trí</span></a>`).join('')
			: '<div class="empty-state"><h2>Chưa có công ty</h2><p>Thông tin nhà tuyển dụng sẽ được hiển thị tại đây.</p></div>';
		[...companyListElement.querySelectorAll('.company-card')].forEach((card, index) => {
			const initials = card.querySelector('.company-logo');
			if (initials) initials.outerHTML = renderCompanyLogo(featuredCompanies[index]);
		});
	}

	function handleSearch(event) {
		event.preventDefault();
		const formData = new FormData(event.currentTarget);
		const parameters = new URLSearchParams();
		const keyword = String(formData.get('keyword') || '').trim();
		const location = String(formData.get('location') || '').trim();

		if (keyword) parameters.set('keyword', keyword);
		if (location) parameters.set('location', location);

		const query = parameters.toString();
		window.location.href = `jobs.html${query ? `?${query}` : ''}`;
	}

	function populateSelect(select, values, placeholder) {
		select.innerHTML = `<option value="">${escapeHTML(placeholder)}</option>${values.map((value) => `<option value="${escapeHTML(value)}">${escapeHTML(value)}</option>`).join('')}`;
	}

	function getSalaryRange(salary) {
		const values = String(salary || '').match(/\d+(?:[.,]\d+)?/g) || [];
		const numbers = values.map((value) => Number(value.replace(',', '.')));

		if (!numbers.length) return null;
		return { minimum: numbers[0], maximum: numbers.length > 1 ? numbers[1] : numbers[0] };
	}

	function matchesSalaryFilter(job, filter) {
		if (!filter) return true;
		const salary = getSalaryRange(job.salary);
		if (!salary) return false;

		const ranges = {
			under10: { minimum: 0, maximum: 10 },
			'10-20': { minimum: 10, maximum: 20 },
			'20-30': { minimum: 20, maximum: 30 },
			'30-plus': { minimum: 30, maximum: Infinity }
		};
		const selectedRange = ranges[filter];

		return selectedRange ? salary.minimum <= selectedRange.maximum && salary.maximum >= selectedRange.minimum : true;
	}

	function initializeJobsPage() {
		const jobs = window.Store.get('jobs', []);
		const companies = window.Store.get('companies', []);
		const jobList = Array.isArray(jobs) ? jobs.filter(isPublicJob) : [];
		const companyList = Array.isArray(companies) ? companies : [];
		const companiesById = new Map(companyList.map((company) => [company.id, company]));
		const filterForm = document.querySelector('#jobs-filter-form');
		const keywordInput = filterForm.elements.keyword;
		const categorySelect = filterForm.elements.category;
		const locationSelect = filterForm.elements.location;
		const salarySelect = filterForm.elements.salary;
		const typeSelect = filterForm.elements.type;
		const sortSelect = document.querySelector('#jobs-sort');
		const resultsCount = document.querySelector('#jobs-results-count');
		const resultsList = document.querySelector('#jobs-results-list');
		const pagination = document.querySelector('#jobs-pagination');
		const perPage = 9;

		populateSelect(categorySelect, [...new Set(jobList.map((job) => job.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi')), 'Tất cả ngành nghề');
		populateSelect(locationSelect, [...new Set(jobList.map((job) => job.location).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi')), 'Tất cả địa điểm');
		populateSelect(typeSelect, [...new Set(jobList.map((job) => job.type).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi')), 'Tất cả hình thức');

		function syncFormFromUrl() {
			const currentQuery = new URLSearchParams(window.location.search);
			keywordInput.value = currentQuery.get('keyword') || '';
			categorySelect.value = currentQuery.get('category') || '';
			locationSelect.value = currentQuery.get('location') || '';
			salarySelect.value = currentQuery.get('salary') || '';
			typeSelect.value = currentQuery.get('type') || '';
			sortSelect.value = currentQuery.get('sort') || 'newest';
		}

		function getFiltersFromForm() {
			return {
				keyword: keywordInput.value.trim().toLocaleLowerCase('vi'),
				category: categorySelect.value,
				location: locationSelect.value,
				salary: salarySelect.value,
				type: typeSelect.value,
				sort: sortSelect.value || 'newest',
				company: new URLSearchParams(window.location.search).get('company') || ''
			};
		}

		function updateUrl(filters, page = 1) {
			const nextQuery = new URLSearchParams();
			Object.entries(filters).forEach(([key, value]) => {
				if (value) nextQuery.set(key, value);
			});
			if (page > 1) nextQuery.set('page', String(page));
			const nextUrl = `jobs.html${nextQuery.toString() ? `?${nextQuery}` : ''}`;
			window.history.pushState({}, '', nextUrl);
		}

		function renderResults() {
			const filters = getFiltersFromForm();
			const filteredJobs = jobList.filter((job) => {
				const company = companiesById.get(job.companyId);
				const searchableText = [job.title, job.category, job.location, company?.name].join(' ').toLocaleLowerCase('vi');

				return (!filters.keyword || searchableText.includes(filters.keyword))
					&& (!filters.category || job.category === filters.category)
					&& (!filters.location || job.location === filters.location)
					&& matchesSalaryFilter(job, filters.salary)
					&& (!filters.type || job.type === filters.type)
					&& (!filters.company || job.companyId === filters.company);
			});

			filteredJobs.sort((first, second) => {
				if (filters.sort === 'salary-desc') return (getSalaryRange(second.salary)?.maximum || 0) - (getSalaryRange(first.salary)?.maximum || 0);
				if (filters.sort === 'salary-asc') return (getSalaryRange(first.salary)?.minimum || 0) - (getSalaryRange(second.salary)?.minimum || 0);
				return new Date(second.postedAt) - new Date(first.postedAt);
			});

			const totalPages = Math.ceil(filteredJobs.length / perPage);
			const requestedPage = Number(new URLSearchParams(window.location.search).get('page')) || 1;
			const currentPage = Math.min(Math.max(requestedPage, 1), Math.max(totalPages, 1));
			const startIndex = (currentPage - 1) * perPage;
			const pageJobs = filteredJobs.slice(startIndex, startIndex + perPage);

			resultsCount.textContent = filteredJobs.length
				? `Hiển thị ${startIndex + 1} - ${startIndex + pageJobs.length} trong ${filteredJobs.length} việc làm`
				: 'Không tìm thấy việc làm phù hợp';
			resultsList.innerHTML = pageJobs.length
				? pageJobs.map((job) => renderJobCard(job, companiesById)).join('')
				: '<div class="empty-state"><span class="empty-state__icon" aria-hidden="true">⌕</span><h2>Chưa tìm thấy việc làm</h2><p>Thử thay đổi từ khóa hoặc bộ lọc để xem thêm cơ hội phù hợp.</p></div>';

			pagination.innerHTML = totalPages > 1
				? Array.from({ length: totalPages }, (_, index) => {
					const page = index + 1;
					const pageQuery = new URLSearchParams(window.location.search);
					if (page === 1) pageQuery.delete('page');
					else pageQuery.set('page', String(page));
					const current = page === currentPage ? ' aria-current="page"' : '';
					const pageHref = pageQuery.toString();
					return `<a class="pagination__link${page === currentPage ? ' is-active' : ''}" href="jobs.html${pageHref ? `?${escapeHTML(pageHref)}` : ''}" data-page="${page}"${current}>${page}</a>`;
				}).join('')
				: '';
		}

		syncFormFromUrl();
		filterForm.addEventListener('submit', (event) => {
			event.preventDefault();
			updateUrl(getFiltersFromForm());
			renderResults();
		});
		sortSelect.addEventListener('change', () => {
			updateUrl(getFiltersFromForm());
			renderResults();
		});
		document.querySelector('#clear-job-filters').addEventListener('click', () => {
			filterForm.reset();
			sortSelect.value = 'newest';
			window.history.pushState({}, '', 'jobs.html');
			renderResults();
		});
		pagination.addEventListener('click', (event) => {
			const pageLink = event.target.closest('a[data-page]');
			if (!pageLink) return;
			event.preventDefault();
			window.history.pushState({}, '', pageLink.href);
			renderResults();
			window.scrollTo({ top: document.querySelector('#jobs-app').offsetTop - 16, behavior: 'smooth' });
		});
		window.addEventListener('popstate', () => {
			syncFormFromUrl();
			renderResults();
		});
		renderResults();
	}

	function renderDetailList(items) {
		return `<ul class="detail-list">${items.map((item) => `<li>${escapeHTML(item)}</li>`).join('')}</ul>`;
	}

	// Kiểm tra từng trường của đơn ứng tuyển và đặt thông báo ngay dưới trường tương ứng.
	function validateApplicationField(form, fieldName) {
		const field = form.elements.namedItem(fieldName);
		const error = form.querySelector(`#${field.id}-error`);
		let message = '';

		if (fieldName === 'name' && field.value.trim().length < 2) message = 'Vui lòng nhập họ tên hợp lệ.';
		if (fieldName === 'email') {
			const email = field.value.trim();
			if (!email) message = 'Vui lòng nhập email.';
			else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) message = 'Email chưa đúng định dạng.';
		}
		if (fieldName === 'phone') {
			const digits = field.value.replace(/\D/g, '');
			if (digits.length < 9 || digits.length > 12) message = 'Số điện thoại cần có từ 9 đến 12 chữ số.';
		}
		if (fieldName === 'coverLetter' && !field.value.trim()) message = 'Vui lòng viết thư giới thiệu.';
		if (fieldName === 'cv') {
			if (!field.files.length) message = 'Vui lòng chọn tệp CV.';
			else if (field.files[0].size > MAX_RESUME_SIZE) message = 'CV không được vượt quá 15MB.';
		}

		field.setAttribute('aria-invalid', String(Boolean(message)));
		error.textContent = message;
		return !message;
	}

	// Lưu nội dung CV trong IndexedDB; localStorage chỉ giữ tên file và mã tham chiếu.
	function bindApplicationForm(form, job, user) {
		const fields = ['name', 'email', 'phone', 'coverLetter', 'cv'];
		fields.forEach((fieldName) => {
			const field = form.elements.namedItem(fieldName);
			field.addEventListener('input', () => validateApplicationField(form, fieldName));
			field.addEventListener('change', () => validateApplicationField(form, fieldName));
			field.addEventListener('blur', () => validateApplicationField(form, fieldName));
		});

		form.elements.namedItem('name').value = user.name || '';
		form.elements.namedItem('email').value = user.email || '';
		form.addEventListener('submit', async (event) => {
			event.preventDefault();
			const valid = fields.map((fieldName) => validateApplicationField(form, fieldName)).every(Boolean);
			if (!valid) return;

			const applications = window.Store.get('applications', []);
			const applicationList = Array.isArray(applications) ? applications : [];
			const alreadyApplied = applicationList.some((application) => application.jobId === job.id && application.candidateId === user.id);
			if (alreadyApplied) {
				window.showToast('Bạn đã ứng tuyển vị trí này rồi.', 'warning');
				form.remove();
				return;
			}

			const applicationId = `application-${Date.now()}`;
			const cvFile = form.elements.namedItem('cv').files[0];
			try {
				await saveResumeFile(applicationId, cvFile);
			} catch (error) {
				window.showToast(error.message || 'Không thể lưu CV trong trình duyệt.', 'error');
				return;
			}

			const application = {
				id: applicationId,
				resumeId: applicationId,
				jobId: job.id,
				candidateId: user.id,
				candidateName: form.elements.namedItem('name').value.trim(),
				candidateEmail: form.elements.namedItem('email').value.trim(),
				phone: form.elements.namedItem('phone').value.trim(),
				coverLetter: form.elements.namedItem('coverLetter').value.trim(),
				cvFileName: cvFile.name,
				cvFileType: cvFile.type || '',
				status: 'submitted',
				appliedAt: new Date().toISOString()
			};

			if (!window.Store.set('applications', [...applicationList, application])) {
				await deleteResumeFile(applicationId).catch(() => undefined);
				window.showToast('Không thể lưu hồ sơ ứng tuyển. Vui lòng thử lại.', 'error');
				return;
			}

			window.showToast('Hồ sơ ứng tuyển đã được gửi.', 'success');
			window.location.assign('profile.html');
		});

		form.querySelector('#cancel-application').addEventListener('click', () => {
			form.closest('#application-section').remove();
		});
	}

	function renderApplicationStatus(status) {
		const labels = {
			submitted: 'Đã nộp',
			viewed: 'Đã xem',
			interview: 'Phỏng vấn',
			rejected: 'Từ chối'
		};
		const label = labels[status] || status || 'Đã nộp';
		const statusClass = {
			submitted: 'status--submitted',
			viewed: 'status--viewed',
			interview: 'status--interview',
			rejected: 'status--rejected'
		}[status] || 'status--submitted';

		return `<span class="application-status ${statusClass}">${escapeHTML(label)}</span>`;
	}

	// Dựng hai tab hồ sơ từ các khóa ứng tuyển và việc đã lưu trong localStorage.
	function initializeProfilePage() {
		const app = document.querySelector('#profile-app');
		const user = getCurrentUser();
		if (!user) return;

		const jobs = window.Store.get('jobs', []);
		const companies = window.Store.get('companies', []);
		const applications = window.Store.get('applications', []);
		const savedJobIds = window.Store.get('savedJobs', []);
		const jobList = Array.isArray(jobs) ? jobs : [];
		const applicationList = Array.isArray(applications) ? applications : [];
		const savedList = Array.isArray(savedJobIds) ? savedJobIds : [];
		const companiesById = new Map((Array.isArray(companies) ? companies : []).map((company) => [company.id, company]));
		const candidateApplications = applicationList
			.filter((application) => application.candidateId === user.id)
			.sort((first, second) => new Date(second.appliedAt) - new Date(first.appliedAt));
		const candidateSavedJobs = savedList
			.map((jobId) => jobList.find((job) => job.id === jobId))
			.filter(Boolean);
		const applicationsContainer = document.querySelector('#profile-applications');
		const savedJobsContainer = document.querySelector('#profile-saved-jobs');

		document.querySelector('#profile-welcome').textContent = `Xin chào ${user.name || user.email}, đây là hoạt động tuyển dụng của bạn.`;
		document.querySelector('#applications-count').textContent = String(candidateApplications.length);
		document.querySelector('#saved-jobs-count').textContent = String(candidateSavedJobs.length);
		applicationsContainer.innerHTML = candidateApplications.length
			? candidateApplications.map((application) => {
				const job = jobList.find((item) => item.id === application.jobId);
				if (!job) return '';
				const company = companiesById.get(job.companyId);
				const appliedDate = new Date(application.appliedAt);
				const dateLabel = Number.isNaN(appliedDate.getTime()) ? '' : new Intl.DateTimeFormat('vi-VN').format(appliedDate);
				return `<article class="application-item"><div class="application-item__info"><h3><a href="job-detail.html?id=${encodeURIComponent(job.id)}">${escapeHTML(job.title)}</a></h3><p>${escapeHTML(company?.name || 'Nhà tuyển dụng')} · ${escapeHTML(job.location)}${dateLabel ? ` · Nộp ngày ${escapeHTML(dateLabel)}` : ''}</p></div><div class="application-item__actions">${renderApplicationStatus(application.status)}<span class="application-item__cv">CV: ${escapeHTML(application.cvFileName || 'Chưa đính kèm')}</span><label class="button button--outline resume-upload-label">Cập nhật CV<input class="resume-upload-input" type="file" accept=".pdf,.doc,.docx" data-update-resume data-application-id="${escapeHTML(application.id)}" aria-label="Cập nhật CV cho ${escapeHTML(job.title)}"></label></div></article>`;
			}).join('')
			: '<div class="empty-state"><span class="empty-state__icon" aria-hidden="true">↗</span><h2>Chưa có hồ sơ ứng tuyển</h2><p>Các vị trí bạn ứng tuyển sẽ được tổng hợp tại đây.</p><a class="button button--primary" href="jobs.html">Tìm việc làm</a></div>';
		savedJobsContainer.innerHTML = candidateSavedJobs.length
			? candidateSavedJobs.map((job) => `<div class="profile-saved-row">${renderJobCard(job, companiesById)}<button class="button button--outline remove-saved-job" type="button" data-job-id="${escapeHTML(job.id)}" aria-label="Bỏ lưu ${escapeHTML(job.title)}">Bỏ lưu</button></div>`).join('')
			: '<div class="empty-state"><span class="empty-state__icon" aria-hidden="true">♡</span><h2>Chưa có việc làm đã lưu</h2><p>Lưu những vị trí bạn quan tâm để xem lại sau.</p><a class="button button--primary" href="jobs.html">Khám phá việc làm</a></div>';

		const tabs = [...app.querySelectorAll('[role="tab"]')];
		tabs.forEach((tab) => {
			tab.onclick = () => {
			tabs.forEach((item) => {
				const isActive = item === tab;
				item.classList.toggle('is-active', isActive);
				item.setAttribute('aria-selected', String(isActive));
				document.getElementById(item.getAttribute('aria-controls')).hidden = !isActive;
			});
			};
		});
		applicationsContainer.onchange = async (event) => {
			const fileInput = event.target.closest('[data-update-resume]');
			if (!fileInput || !fileInput.files.length) return;

			const file = fileInput.files[0];
			if (file.size > MAX_RESUME_SIZE) {
				window.showToast('CV không được vượt quá 15MB.', 'warning');
				fileInput.value = '';
				return;
			}

			const latestApplications = window.Store.get('applications', []);
			const latestApplicationList = Array.isArray(latestApplications) ? latestApplications : [];
			const targetApplication = latestApplicationList.find((application) => application.id === fileInput.dataset.applicationId && application.candidateId === user.id);
			if (!targetApplication) return;
			try {
				await saveResumeFile(targetApplication.resumeId || targetApplication.id, file);
				const updatedApplications = latestApplicationList.map((application) => application.id === targetApplication.id
					? { ...application, resumeId: application.id, cvFileName: file.name, cvFileType: file.type || '' }
					: application);
				if (!window.Store.set('applications', updatedApplications)) {
					window.showToast('Không thể cập nhật thông tin CV.', 'error');
					return;
				}
				fileInput.closest('.application-item').querySelector('.application-item__cv').textContent = `CV: ${file.name}`;
				window.showToast('Đã cập nhật CV cho hồ sơ ứng tuyển.', 'success');
			} catch (error) {
				window.showToast(error.message || 'Không thể lưu CV trong trình duyệt.', 'error');
			}
			fileInput.value = '';
		};
		savedJobsContainer.onclick = (event) => {
			const removeButton = event.target.closest('.remove-saved-job');
			if (!removeButton) return;

			const remainingIds = savedList.filter((jobId) => jobId !== removeButton.dataset.jobId);
			window.Store.set('savedJobs', remainingIds);
			initializeProfilePage();
			document.querySelector('#saved-jobs-tab').click();
		};
	}

	function ensureEmployerCompany(user) {
		const companies = window.Store.get('companies', []);
		const companyList = Array.isArray(companies) ? companies : [];
		let company = companyList.find((item) => item.ownerId === user.id);

		// Tách tài khoản demo cũ khỏi FPT mà không đổi companyId của dữ liệu FPT mẫu.
		if (!company && user.id === 'user-employer' && user.companyId === 'company-01') {
			const legacyCompanyId = user.companyId;
			const companyId = `company-${user.id}`;
			company = companyList.find((item) => item.id === companyId) || {
				id: companyId,
				ownerId: user.id,
				name: user.companyName || 'Công ty tuyển dụng mẫu',
				initials: 'CTM',
				location: '',
				industry: 'Đang cập nhật'
			};
			if (!companyList.some((item) => item.id === company.id)) {
				window.Store.set('companies', [...companyList, company]);
			}

			const jobs = window.Store.get('jobs', []);
			if (Array.isArray(jobs)) {
				window.Store.set('jobs', jobs.map((job) => job.employerId === user.id || (!job.employerId && job.companyId === legacyCompanyId)
					? { ...job, companyId: company.id, employerId: user.id }
					: job));
			}
			const users = window.Store.get('users', []);
			if (Array.isArray(users)) {
				window.Store.set('users', users.map((account) => account.id === user.id
					? { ...account, companyId: company.id, companyName: company.name }
					: account));
			}
			Object.assign(user, { companyId: company.id, companyName: company.name });
			window.Store.set('currentUser', user);
			return company;
		}

		if (company) return company;

		const linkedCompany = companyList.find((item) => item.id === user.companyId);
		if (linkedCompany && (!linkedCompany.ownerId || linkedCompany.ownerId === user.id)) return linkedCompany;

		const companyName = user.companyName || user.name || 'Doanh nghiệp mới';
		const initials = companyName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase('vi');
		company = {
			id: `company-${user.id}`,
			ownerId: user.id,
			name: companyName,
			initials,
			location: '',
			industry: 'Đang cập nhật'
		};

		window.Store.set('companies', [...companyList, company]);
		const users = window.Store.get('users', []);
		if (Array.isArray(users)) {
			window.Store.set('users', users.map((account) => account.id === user.id ? { ...account, companyId: company.id } : account));
		}
		window.Store.set('currentUser', { ...user, companyId: company.id });
		user.companyId = company.id;
		return company;
	}

	function employerJobStatus(status) {
		const labels = { pending: 'Chờ duyệt', approved: 'Đang tuyển', active: 'Đang tuyển', closed: 'Đã đóng' };
		const statusClass = { pending: 'status--pending', approved: 'status--active', active: 'status--active', closed: 'status--closed' };
		return `<span class="employer-status ${statusClass[status] || 'status--active'}">${labels[status] || 'Đang tuyển'}</span>`;
	}

	function loadMammothLibrary() {
		if (window.mammoth) return Promise.resolve(window.mammoth);

		return new Promise((resolve, reject) => {
			const script = document.createElement('script');
			script.src = 'https://cdn.jsdelivr.net/npm/mammoth@1.9.0/mammoth.browser.min.js';
			script.async = true;
			script.onload = () => window.mammoth ? resolve(window.mammoth) : reject(new Error('Bộ đọc DOCX chưa sẵn sàng.'));
			script.onerror = () => reject(new Error('Không tải được bộ đọc DOCX.'));
			document.head.append(script);
		});
	}

	// Chỉ giữ các thẻ định dạng văn bản cơ bản, loại bỏ script và thuộc tính nhúng từ file DOCX.
	function sanitizeResumeHtml(html) {
		const allowedTags = new Set(['A', 'B', 'BLOCKQUOTE', 'BR', 'EM', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'I', 'LI', 'OL', 'P', 'STRONG', 'TABLE', 'TBODY', 'TD', 'TH', 'THEAD', 'TR', 'U', 'UL']);
		const blockedTags = new Set(['IFRAME', 'OBJECT', 'SCRIPT', 'STYLE', 'SVG', 'VIDEO', 'AUDIO']);
		const parsed = new DOMParser().parseFromString(html, 'text/html');
		const fragment = document.createDocumentFragment();

		function copySafeNode(source, destination) {
			if (source.nodeType === Node.TEXT_NODE) {
				destination.append(document.createTextNode(source.textContent || ''));
				return;
			}
			if (source.nodeType !== Node.ELEMENT_NODE || blockedTags.has(source.tagName)) return;
			if (!allowedTags.has(source.tagName)) {
				source.childNodes.forEach((child) => copySafeNode(child, destination));
				return;
			}

			const cleanElement = document.createElement(source.tagName.toLowerCase());
			if (source.tagName === 'A') {
				const href = safeExternalUrl(source.getAttribute('href') || '');
				if (href) {
					cleanElement.href = href;
					cleanElement.target = '_blank';
					cleanElement.rel = 'noopener noreferrer';
				}
			}
			source.childNodes.forEach((child) => copySafeNode(child, cleanElement));
			destination.append(cleanElement);
		}

		parsed.body.childNodes.forEach((node) => copySafeNode(node, fragment));
		return fragment;
	}

	function initializeEmployerPage() {
		const user = getCurrentUser();
		if (!user || user.role !== 'employer') return;

		const company = ensureEmployerCompany(user);
		const form = document.querySelector('#employer-job-form');
		const companyForm = document.querySelector('#employer-company-form');
		const jobRows = document.querySelector('#employer-job-rows');
		const applicantsSection = document.querySelector('#employer-applicants-section');
		const applicantList = document.querySelector('#employer-applicant-list');
		const categoryOptions = document.querySelector('#employer-category-options');
		const resumeViewer = document.querySelector('#resume-viewer');
		const resumePdfPreview = document.querySelector('#resume-pdf-preview');
		const resumeDocxPreview = document.querySelector('#resume-docx-preview');
		const resumeDownload = document.querySelector('#download-resume');
		let activeResumeUrl = '';
		let activeApplicantJobId = '';

		async function openResumePreview(application) {
			const message = document.querySelector('#resume-viewer-message');
			const title = document.querySelector('#resume-viewer-title');
			resumePdfPreview.hidden = true;
			resumePdfPreview.removeAttribute('src');
			resumeDocxPreview.hidden = true;
			resumeDocxPreview.replaceChildren();
			resumeDownload.hidden = true;
			message.textContent = '';
			title.textContent = application.cvFileName || 'CV ứng viên';

			try {
				const resume = await getResumeFile(application.resumeId || application.id);
				if (!resume?.fileBlob) {
					message.textContent = 'Đơn cũ chỉ lưu tên CV, chưa có nội dung tệp. Ứng viên cần cập nhật CV trong trang hồ sơ.';
					resumeViewer.showModal();
					return;
				}

				activeResumeUrl = URL.createObjectURL(resume.fileBlob);
				title.textContent = resume.fileName || application.cvFileName || 'CV ứng viên';
				resumeDownload.href = activeResumeUrl;
				resumeDownload.download = resume.fileName || application.cvFileName || 'CV';
				resumeDownload.hidden = false;
				const fileName = resume.fileName || application.cvFileName || '';
				const isPdf = resume.fileType === 'application/pdf' || /\.pdf$/i.test(fileName);
				if (isPdf) {
					resumePdfPreview.src = activeResumeUrl;
					resumePdfPreview.hidden = false;
				} else if (/\.docx$/i.test(fileName)) {
					message.textContent = 'Đang tạo bản xem trước DOCX ngay trên trình duyệt.';
					const mammoth = await loadMammothLibrary();
					const result = await mammoth.convertToHtml({ arrayBuffer: await resume.fileBlob.arrayBuffer() });
					resumeDocxPreview.replaceChildren(sanitizeResumeHtml(result.value));
					resumeDocxPreview.hidden = false;
					message.textContent = 'Bản xem trước được xử lý trong trình duyệt; tệp gốc vẫn có thể tải xuống.';
				} else {
					message.textContent = 'Định dạng DOC cũ chưa xem trước trực tiếp được. Có thể tải tệp xuống để mở bằng ứng dụng văn phòng.';
				}
				resumeViewer.showModal();
			} catch (error) {
				message.textContent = error.message || 'Không thể mở CV. Bạn vẫn có thể thử tải tệp xuống.';
				if (activeResumeUrl) resumeDownload.hidden = false;
				resumeViewer.showModal();
			}
		}

		function releaseResumePreview() {
			resumePdfPreview.removeAttribute('src');
			if (activeResumeUrl) URL.revokeObjectURL(activeResumeUrl);
			activeResumeUrl = '';
		}

		resumeViewer.addEventListener('close', releaseResumePreview);
		document.querySelector('#close-resume-viewer').addEventListener('click', () => resumeViewer.close());

		document.querySelector('#employer-company-name').textContent = company.name;
		['companyName', 'industry', 'location', 'website', 'logoUrl'].forEach((fieldName) => {
			const field = companyForm.elements.namedItem(fieldName);
			field.value = fieldName === 'companyName' ? company.name : company[fieldName] || '';
		});
		['website', 'logoUrl'].forEach((fieldName) => {
			companyForm.elements.namedItem(fieldName).addEventListener('input', (event) => event.currentTarget.setCustomValidity(''));
		});
		companyForm.addEventListener('submit', (event) => {
			event.preventDefault();
			const websiteField = companyForm.elements.namedItem('website');
			const logoField = companyForm.elements.namedItem('logoUrl');
			[websiteField, logoField].forEach((field) => {
				if (field.value && (!safeExternalUrl(field.value) || new URL(field.value).protocol !== 'https:')) {
					field.setCustomValidity('Đường dẫn cần bắt đầu bằng https://.');
				}
			});
			if (!companyForm.reportValidity()) return;

			const companyName = companyForm.elements.namedItem('companyName').value.trim();
			const companyFields = {
				name: companyName,
				initials: companyName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toLocaleUpperCase('vi'),
				industry: companyForm.elements.namedItem('industry').value.trim() || 'Đang cập nhật',
				location: companyForm.elements.namedItem('location').value.trim(),
				website: websiteField.value.trim(),
				logoUrl: logoField.value.trim()
			};
			const companies = window.Store.get('companies', []);
			const companyList = Array.isArray(companies) ? companies : [];
			const updatedCompanies = companyList.map((item) => item.id === company.id ? { ...item, ...companyFields } : item);
			if (!window.Store.set('companies', updatedCompanies)) {
				window.showToast('Không thể cập nhật hồ sơ công ty.', 'error');
				return;
			}

			const users = window.Store.get('users', []);
			if (Array.isArray(users)) {
				window.Store.set('users', users.map((account) => account.id === user.id ? { ...account, companyName, industry: companyFields.industry, location: companyFields.location, website: companyFields.website, logoUrl: companyFields.logoUrl } : account));
			}
			Object.assign(company, companyFields);
			Object.assign(user, { companyName, industry: companyFields.industry, location: companyFields.location, website: companyFields.website, logoUrl: companyFields.logoUrl });
			window.Store.set('currentUser', user);
			document.querySelector('#employer-company-name').textContent = companyName;
			window.showToast('Đã cập nhật hồ sơ công ty.', 'success');
			renderJobs();
		});
		const categoryNames = [...new Set((window.Store.get('jobs', []) || []).map((job) => job.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
		categoryOptions.innerHTML = categoryNames.map((category) => `<option value="${escapeHTML(category)}"></option>`).join('');

		function getOwnedJobs() {
			const jobs = window.Store.get('jobs', []);
			return (Array.isArray(jobs) ? jobs : []).filter((job) => job.employerId === user.id || (!job.employerId && job.companyId === company.id));
		}

		function getApplications() {
			const applications = window.Store.get('applications', []);
			return Array.isArray(applications) ? applications : [];
		}

		function updateStats() {
			const ownedJobs = getOwnedJobs();
			const jobIds = new Set(ownedJobs.map((job) => job.id));
			const applicantCount = getApplications().filter((application) => jobIds.has(application.jobId)).length;
			document.querySelector('#employer-job-count').textContent = String(ownedJobs.length);
			document.querySelector('#employer-applicant-count').textContent = String(applicantCount);
		}

		function renderJobs() {
			const ownedJobs = getOwnedJobs().sort((first, second) => new Date(second.postedAt) - new Date(first.postedAt));
			const applications = getApplications();
			jobRows.innerHTML = ownedJobs.length
				? ownedJobs.map((job) => {
					const applicantCount = applications.filter((application) => application.jobId === job.id).length;
					const postedDate = new Date(`${job.postedAt}T00:00:00`);
					const dateLabel = Number.isNaN(postedDate.getTime()) ? '—' : new Intl.DateTimeFormat('vi-VN').format(postedDate);
					return `<tr><th scope="row"><a href="job-detail.html?id=${encodeURIComponent(job.id)}">${escapeHTML(job.title)}</a><span>${escapeHTML(job.location)} · ${escapeHTML(job.type)}</span></th><td>${escapeHTML(dateLabel)}</td><td>${employerJobStatus(job.status || 'approved')}</td><td>${applicantCount}</td><td><div class="employer-row-actions"><button class="button button--outline" type="button" data-action="applicants" data-job-id="${escapeHTML(job.id)}">Ứng viên</button><button class="button button--outline" type="button" data-action="edit" data-job-id="${escapeHTML(job.id)}">Sửa</button><button class="button button--danger" type="button" data-action="delete" data-job-id="${escapeHTML(job.id)}">Xóa</button></div></td></tr>`;
				}).join('')
				: '<tr><td class="employer-empty-cell" colspan="5"><div class="empty-state"><h2>Chưa có tin tuyển dụng</h2><p>Đăng vị trí đầu tiên để bắt đầu nhận hồ sơ ứng viên.</p><a class="button button--primary" href="#job-form-section">Đăng tin tuyển dụng</a></div></td></tr>';
			updateStats();
		}

		function renderApplicants(jobId) {
			const job = getOwnedJobs().find((item) => item.id === jobId);
			if (!job) return;

			activeApplicantJobId = jobId;
			document.querySelector('#employer-applicants-heading').textContent = `Ứng viên · ${job.title}`;
			const applications = getApplications()
				.filter((application) => application.jobId === jobId)
				.sort((first, second) => new Date(second.appliedAt) - new Date(first.appliedAt));
			applicantList.innerHTML = applications.length
				? applications.map((application) => {
					const appliedDate = new Date(application.appliedAt);
					const dateLabel = Number.isNaN(appliedDate.getTime()) ? '' : new Intl.DateTimeFormat('vi-VN').format(appliedDate);
					return `<article class="employer-applicant"><div class="employer-applicant__header"><div><h3>${escapeHTML(application.candidateName || 'Ứng viên')}</h3><p>${escapeHTML(application.candidateEmail || '')}${application.phone ? ` · ${escapeHTML(application.phone)}` : ''}${dateLabel ? ` · Nộp ngày ${escapeHTML(dateLabel)}` : ''}</p></div>${renderApplicationStatus(application.status || 'submitted')}</div>${application.coverLetter ? `<p class="employer-applicant__letter">${escapeHTML(application.coverLetter)}</p>` : ''}<p class="employer-applicant__cv">CV: ${escapeHTML(application.cvFileName || 'Chưa đính kèm')}</p><label class="applicant-status-control"><span>Trạng thái hồ sơ</span><select class="form-control" data-application-status data-application-id="${escapeHTML(application.id)}"><option value="submitted"${(application.status || 'submitted') === 'submitted' ? ' selected' : ''}>Đã nộp</option><option value="viewed"${application.status === 'viewed' ? ' selected' : ''}>Đã xem</option><option value="interview"${application.status === 'interview' ? ' selected' : ''}>Phỏng vấn</option><option value="rejected"${application.status === 'rejected' ? ' selected' : ''}>Từ chối</option></select></label></article>`;
				}).join('')
				: '<div class="empty-state"><h2>Chưa có hồ sơ ứng tuyển</h2><p>Hồ sơ ứng viên sẽ xuất hiện tại đây khi có người ứng tuyển.</p></div>';
			applications.forEach((application, index) => {
				const applicantCard = applicantList.querySelectorAll('.employer-applicant')[index];
				if (!applicantCard) return;

				const viewButton = document.createElement('button');
				viewButton.className = 'button button--outline';
				viewButton.type = 'button';
				viewButton.dataset.action = 'view-resume';
				viewButton.dataset.applicationId = application.id;
				viewButton.textContent = 'Xem CV';
				applicantCard.querySelector('.employer-applicant__cv')?.insertAdjacentElement('afterend', viewButton);
			});
			applicantsSection.hidden = false;
			applicantsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
		}

		function resetJobForm() {
			form.reset();
			form.elements.namedItem('jobId').value = '';
			document.querySelector('#employer-form-heading').textContent = 'Đăng tin tuyển dụng';
			document.querySelector('#save-employer-job').textContent = 'Đăng tin';
			document.querySelector('#cancel-employer-edit').hidden = true;
		}

		form.addEventListener('submit', (event) => {
			event.preventDefault();
			if (!form.reportValidity()) return;

			const fields = Object.fromEntries(new FormData(form).entries());
			const ownedJobs = getOwnedJobs();
			const existingJob = ownedJobs.find((job) => job.id === fields.jobId);
			if (fields.jobId && !existingJob) {
				window.showToast('Bạn không có quyền chỉnh sửa tin này.', 'error');
				resetJobForm();
				return;
			}

			const jobData = {
				...(existingJob || {}),
				id: existingJob?.id || `job-${Date.now()}`,
				employerId: user.id,
				companyId: company.id,
				title: String(fields.title).trim(),
				category: String(fields.category).trim(),
				location: String(fields.location).trim(),
				salary: String(fields.salary).trim(),
				type: fields.type,
				experience: String(fields.experience).trim(),
				description: String(fields.description).trim(),
				requirements: String(fields.requirements || '').split('\n').map((item) => item.trim()).filter(Boolean),
				benefits: String(fields.benefits || '').split('\n').map((item) => item.trim()).filter(Boolean),
				postedAt: existingJob?.postedAt || new Date().toISOString().slice(0, 10),
				status: existingJob?.status || 'pending',
				featured: existingJob?.featured || false
			};
			const allJobs = window.Store.get('jobs', []);
			const nextJobs = Array.isArray(allJobs)
				? existingJob ? allJobs.map((job) => job.id === existingJob.id ? jobData : job) : [...allJobs, jobData]
				: [jobData];

			if (!window.Store.set('jobs', nextJobs)) {
				window.showToast('Không thể lưu tin tuyển dụng. Vui lòng thử lại.', 'error');
				return;
			}

			window.showToast(existingJob ? 'Đã cập nhật tin tuyển dụng.' : 'Đã đăng tin. Tin đang chờ duyệt.', 'success');
			resetJobForm();
			renderJobs();
		});

		form.addEventListener('click', (event) => {
			if (event.target.closest('#cancel-employer-edit')) resetJobForm();
		});

		jobRows.addEventListener('click', async (event) => {
			const button = event.target.closest('button[data-action]');
			if (!button) return;

			const job = getOwnedJobs().find((item) => item.id === button.dataset.jobId);
			if (!job) return;
			if (button.dataset.action === 'applicants') {
				renderApplicants(job.id);
				return;
			}
			if (button.dataset.action === 'edit') {
				form.elements.namedItem('jobId').value = job.id;
				['title', 'category', 'location', 'salary', 'type', 'experience', 'description'].forEach((fieldName) => {
					form.elements.namedItem(fieldName).value = job[fieldName] || '';
				});
				form.elements.namedItem('requirements').value = Array.isArray(job.requirements) ? job.requirements.join('\n') : '';
				form.elements.namedItem('benefits').value = Array.isArray(job.benefits) ? job.benefits.join('\n') : '';
				document.querySelector('#employer-form-heading').textContent = 'Chỉnh sửa tin tuyển dụng';
				document.querySelector('#save-employer-job').textContent = 'Lưu thay đổi';
				document.querySelector('#cancel-employer-edit').hidden = false;
				form.scrollIntoView({ behavior: 'smooth', block: 'start' });
				form.elements.namedItem('title').focus();
				return;
			}
			if (button.dataset.action === 'delete' && window.confirm(`Xóa tin “${job.title}” và toàn bộ hồ sơ ứng tuyển liên quan?`)) {
				const allJobs = window.Store.get('jobs', []);
				const applications = getApplications();
				const removedApplications = applications.filter((application) => application.jobId === job.id);
				await Promise.all(removedApplications.map((application) => deleteResumeFile(application.resumeId || application.id).catch(() => false)));
				window.Store.set('jobs', allJobs.filter((item) => item.id !== job.id));
				window.Store.set('applications', applications.filter((application) => application.jobId !== job.id));
				if (activeApplicantJobId === job.id) {
					activeApplicantJobId = '';
					applicantsSection.hidden = true;
				}
				window.showToast('Đã xóa tin tuyển dụng.', 'success');
				renderJobs();
			}
		});

		applicantList.addEventListener('change', (event) => {
			const select = event.target.closest('[data-application-status]');
			if (!select) return;

			const applications = getApplications();
			const currentApplication = applications.find((application) => application.id === select.dataset.applicationId);
			if (!currentApplication) return;
			const updatedApplications = applications.map((application) => application.id === select.dataset.applicationId
				? { ...application, status: select.value }
				: application);

			if (!window.Store.set('applications', updatedApplications)) {
				select.value = currentApplication.status || 'submitted';
				window.showToast('Không thể cập nhật trạng thái hồ sơ.', 'error');
				return;
			}

			const statusElement = select.closest('.employer-applicant').querySelector('.application-status');
			statusElement.outerHTML = renderApplicationStatus(select.value);
			window.showToast('Đã cập nhật trạng thái hồ sơ.', 'success');
			renderJobs();
		});

		applicantList.addEventListener('click', async (event) => {
			const button = event.target.closest('[data-action="view-resume"]');
			if (!button || !getOwnedJobs().some((job) => job.id === activeApplicantJobId)) return;

			const application = getApplications().find((item) => item.id === button.dataset.applicationId && item.jobId === activeApplicantJobId);
			if (application) await openResumePreview(application);
		});

		applicantList.addEventListener('click', async (event) => {
			const button = event.target.closest('[data-action="view-resume"]');
			if (!button || !getOwnedJobs().some((job) => job.id === activeApplicantJobId)) return;

			const application = getApplications().find((item) => item.id === button.dataset.applicationId && item.jobId === activeApplicantJobId);
			if (application) await openResumePreview(application);
		});

		document.querySelector('#close-employer-applicants').addEventListener('click', () => {
			activeApplicantJobId = '';
			applicantsSection.hidden = true;
		});

		renderJobs();
	}

	function adminJobStatus(status) {
		const labels = { pending: 'Chờ duyệt', approved: 'Đã duyệt', active: 'Đã duyệt', rejected: 'Từ chối', blocked: 'Đã khóa' };
		const classes = { pending: 'admin-status--pending', approved: 'admin-status--approved', active: 'admin-status--approved', rejected: 'admin-status--rejected', blocked: 'admin-status--blocked' };
		return `<span class="admin-status ${classes[status] || 'admin-status--approved'}">${labels[status] || 'Đã duyệt'}</span>`;
	}

	function initializeAdminPage() {
		const currentUser = getCurrentUser();
		if (!currentUser || currentUser.role !== 'admin') return;

		const jobRows = document.querySelector('#admin-job-rows');
		const userRows = document.querySelector('#admin-user-rows');
		const chart = document.querySelector('#admin-job-chart');
		const statusGroups = [
			{ key: 'pending', label: 'Chờ duyệt' },
			{ key: 'approved', label: 'Đã duyệt' },
			{ key: 'rejected', label: 'Từ chối' },
			{ key: 'blocked', label: 'Đã khóa' }
		];
		const roleLabels = { admin: 'Quản trị viên', employer: 'Nhà tuyển dụng', candidate: 'Ứng viên' };

		function getJobs() {
			const jobs = window.Store.get('jobs', []);
			return Array.isArray(jobs) ? jobs : [];
		}

		function getUsers() {
			const users = window.Store.get('users', []);
			return Array.isArray(users) ? users : [];
		}

		function renderDashboard() {
			const jobs = getJobs();
			const users = getUsers();
			const companies = window.Store.get('companies', []);
			const companyList = Array.isArray(companies) ? companies : [];
			const companiesById = new Map(companyList.map((company) => [company.id, company]));
			const statusCounts = Object.fromEntries(statusGroups.map((group) => [group.key, 0]));

			jobs.forEach((job) => {
				const status = job.status || 'approved';
				const countKey = statusCounts[status] === undefined ? 'approved' : status;
				statusCounts[countKey] += 1;
			});

			const pendingCount = statusCounts.pending;
			document.querySelector('#admin-job-count').textContent = String(jobs.length);
			document.querySelector('#admin-candidate-count').textContent = String(users.filter((user) => user.role === 'candidate').length);
			document.querySelector('#admin-company-count').textContent = String(companyList.length);
			document.querySelector('#admin-user-count').textContent = String(users.length);
			document.querySelector('#admin-pending-count').textContent = `${pendingCount} tin chờ duyệt`;

			chart.innerHTML = jobs.length
				? statusGroups.map((group) => {
					const count = statusCounts[group.key];
					const percentage = Math.round(count / jobs.length * 100);
					return `<div class="admin-chart__row"><span class="admin-chart__label">${group.label}</span><div class="admin-chart__track"><span class="admin-chart__bar admin-chart__bar--${group.key}" style="width:${percentage}%"></span></div><strong>${count}</strong></div>`;
				}).join('')
				: '<div class="empty-state"><h2>Chưa có dữ liệu</h2><p>Biểu đồ sẽ hiển thị sau khi có tin tuyển dụng.</p></div>';

			const sortedJobs = [...jobs].sort((first, second) => {
				const firstPending = (first.status || 'approved') === 'pending' ? 0 : 1;
				const secondPending = (second.status || 'approved') === 'pending' ? 0 : 1;
				return firstPending - secondPending || new Date(second.postedAt) - new Date(first.postedAt);
			});
			jobRows.innerHTML = sortedJobs.length
				? sortedJobs.map((job) => {
					const status = job.status || 'approved';
					const company = companiesById.get(job.companyId);
					const postedDate = new Date(`${job.postedAt}T00:00:00`);
					const dateLabel = Number.isNaN(postedDate.getTime()) ? '—' : new Intl.DateTimeFormat('vi-VN').format(postedDate);
					const actions = status === 'pending'
						? `<button class="button button--primary" type="button" data-action="approve" data-job-id="${escapeHTML(job.id)}">Duyệt</button><button class="button button--outline" type="button" data-action="reject" data-job-id="${escapeHTML(job.id)}">Từ chối</button><button class="button button--danger" type="button" data-action="block" data-job-id="${escapeHTML(job.id)}">Khóa</button>`
						: status === 'blocked'
							? `<button class="button button--primary" type="button" data-action="approve" data-job-id="${escapeHTML(job.id)}">Mở khóa</button>`
							: `<button class="button button--primary" type="button" data-action="approve" data-job-id="${escapeHTML(job.id)}">Duyệt</button><button class="button button--danger" type="button" data-action="block" data-job-id="${escapeHTML(job.id)}">Khóa</button>`;
					return `<tr><th scope="row"><a href="job-detail.html?id=${encodeURIComponent(job.id)}">${escapeHTML(job.title)}</a><span>${escapeHTML(job.category)} · ${escapeHTML(job.location)}</span></th><td>${escapeHTML(company?.name || 'Chưa có công ty')}</td><td>${escapeHTML(dateLabel)}</td><td>${adminJobStatus(status)}</td><td><div class="admin-row-actions">${actions}</div></td></tr>`;
				}).join('')
				: '<tr><td class="admin-empty-cell" colspan="5">Chưa có tin tuyển dụng.</td></tr>';

			userRows.innerHTML = users.length
				? users.map((user) => {
					const locked = Boolean(user.locked);
					const isCurrentUser = user.id === currentUser.id;
					const action = locked ? 'unlock-user' : 'lock-user';
					const label = isCurrentUser ? 'Tài khoản hiện tại' : locked ? 'Mở khóa' : 'Khóa tài khoản';
					return `<tr><th scope="row">${escapeHTML(user.name || 'Người dùng')}</th><td>${escapeHTML(user.email)}</td><td>${escapeHTML(roleLabels[user.role] || user.role)}</td><td><span class="admin-status ${locked ? 'admin-status--blocked' : 'admin-status--approved'}">${locked ? 'Đã khóa' : 'Hoạt động'}</span></td><td><button class="button ${locked ? 'button--primary' : 'button--danger'}" type="button" data-user-id="${escapeHTML(user.id)}" data-action="${action}"${isCurrentUser ? ' disabled title="Không thể khóa tài khoản đang đăng nhập"' : ''}>${label}</button></td></tr>`;
				}).join('')
				: '<tr><td class="admin-empty-cell" colspan="5">Chưa có tài khoản người dùng.</td></tr>';
		}

		jobRows.addEventListener('click', (event) => {
			const button = event.target.closest('button[data-action]');
			if (!button) return;

			const statusByAction = { approve: 'approved', reject: 'rejected', block: 'blocked' };
			const nextStatus = statusByAction[button.dataset.action];
			const jobs = getJobs();
			const updatedJobs = jobs.map((job) => job.id === button.dataset.jobId ? { ...job, status: nextStatus } : job);
			if (!nextStatus || !window.Store.set('jobs', updatedJobs)) {
				window.showToast('Không thể cập nhật trạng thái tin.', 'error');
				return;
			}

			const messages = { approved: 'Tin đã được duyệt và hiển thị công khai.', rejected: 'Tin đã bị từ chối.', blocked: 'Tin đã bị khóa.' };
			window.showToast(messages[nextStatus], 'success');
			renderDashboard();
		});

		userRows.addEventListener('click', (event) => {
			const button = event.target.closest('button[data-user-id]');
			if (!button || button.disabled) return;

			const locked = button.dataset.action === 'lock-user';
			const users = getUsers();
			const updatedUsers = users.map((user) => user.id === button.dataset.userId ? { ...user, locked } : user);
			if (!window.Store.set('users', updatedUsers)) {
				window.showToast('Không thể cập nhật tài khoản.', 'error');
				return;
			}

			window.showToast(locked ? 'Đã khóa tài khoản.' : 'Đã mở khóa tài khoản.', 'success');
			renderDashboard();
		});

		renderDashboard();
	}

	function safeExternalUrl(value) {
		try {
			const url = new URL(value);
			return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
		} catch {
			return '';
		}
	}

	function initializeJobDetailPage() {
		const app = document.querySelector('#job-detail-app');
		const jobId = new URLSearchParams(window.location.search).get('id');
		const jobs = window.Store.get('jobs', []);
		const companies = window.Store.get('companies', []);
		const jobList = Array.isArray(jobs) ? jobs : [];
		const companyList = Array.isArray(companies) ? companies : [];
		const job = jobList.find((item) => item.id === jobId);

		if (!job || (!isPublicJob(job) && getCurrentUser()?.role !== 'admin')) {
			app.innerHTML = '<div class="empty-state job-detail-empty"><span class="empty-state__icon" aria-hidden="true">⌕</span><h1>Không tìm thấy việc làm</h1><p>Tin tuyển dụng có thể đã bị gỡ hoặc đường dẫn không chính xác.</p><a class="button button--primary" href="jobs.html">Quay lại danh sách việc làm</a></div>';
			return;
		}

		const company = companyList.find((item) => item.id === job.companyId);
		const companyName = company?.name || 'Nhà tuyển dụng';
		const companyWebsite = safeExternalUrl(company?.website || '');
		const savedJobIds = window.Store.get('savedJobs', []);
		const isSaved = Array.isArray(savedJobIds) && savedJobIds.includes(job.id);
		const relatedJobs = jobList
			.filter((item) => item.id !== job.id && item.category === job.category)
			.sort((first, second) => new Date(second.postedAt) - new Date(first.postedAt))
			.slice(0, 3);
		const relatedJobIds = new Set(relatedJobs.map((item) => item.id));
		if (relatedJobs.length < 3) {
			relatedJobs.push(...jobList
				.filter((item) => item.id !== job.id && !relatedJobIds.has(item.id))
				.sort((first, second) => new Date(second.postedAt) - new Date(first.postedAt))
				.slice(0, 3 - relatedJobs.length));
		}
		const companiesById = new Map(companyList.map((item) => [item.id, item]));
		const requirements = Array.isArray(job.requirements) ? job.requirements : [];
		const benefits = Array.isArray(job.benefits) ? job.benefits : [];

		app.innerHTML = `<nav class="breadcrumbs" aria-label="Đường dẫn"><a href="index.html">Trang chủ</a><span aria-hidden="true">/</span><a href="jobs.html">Việc làm</a><span aria-hidden="true">/</span><span>${escapeHTML(job.title)}</span></nav><div class="job-detail-layout"><article class="job-detail-content"><header class="job-detail-heading"><div class="job-card__company"><span class="company-logo" aria-hidden="true">${escapeHTML(company?.initials || companyName.slice(0, 2))}</span><div><p class="job-card__company-name">${escapeHTML(companyName)}</p><h1>${escapeHTML(job.title)}</h1></div></div><div class="job-card__tags"><span class="badge badge--primary">${escapeHTML(job.type)}</span><span class="badge">${escapeHTML(job.category)}</span>${job.featured ? '<span class="badge badge--accent">Nổi bật</span>' : ''}</div><div class="job-detail-facts"><span>Địa điểm<strong>${escapeHTML(job.location)}</strong></span><span>Mức lương<strong>${escapeHTML(job.salary)}</strong></span><span>Kinh nghiệm<strong>${escapeHTML(job.experience)}</strong></span></div></header><section class="detail-section"><h2>Mô tả công việc</h2><p>${escapeHTML(job.description || 'Thông tin mô tả đang được cập nhật.')}</p></section><section class="detail-section"><h2>Yêu cầu ứng viên</h2>${requirements.length ? renderDetailList(requirements) : '<p class="text-muted">Thông tin yêu cầu đang được cập nhật.</p>'}</section><section class="detail-section"><h2>Quyền lợi</h2>${benefits.length ? renderDetailList(benefits) : '<p class="text-muted">Thông tin quyền lợi đang được cập nhật.</p>'}</section></article><aside class="job-detail-sidebar"><section class="company-panel"><h2>Thông tin công ty</h2><div class="company-panel__identity"><span class="company-logo" aria-hidden="true">${escapeHTML(company?.initials || companyName.slice(0, 2))}</span><strong>${escapeHTML(companyName)}</strong></div><dl class="company-facts"><div><dt>Lĩnh vực</dt><dd>${escapeHTML(company?.industry || job.category)}</dd></div><div><dt>Địa điểm</dt><dd>${escapeHTML(company?.location || job.location)}</dd></div>${companyWebsite ? `<div><dt>Website</dt><dd><a href="${escapeHTML(companyWebsite)}" target="_blank" rel="noopener noreferrer">${escapeHTML(companyWebsite.replace(/^https?:\/\//, ''))}</a></dd></div>` : ''}</dl><button class="button button--accent button--full" id="apply-job-button" type="button">Ứng tuyển</button><button class="button button--outline button--full" id="save-job-button" type="button" aria-pressed="${isSaved}">${isSaved ? 'Đã lưu việc làm' : 'Lưu việc làm'}</button></section></aside></div><section class="section related-jobs" aria-labelledby="related-jobs-heading"><div class="section-heading"><p class="section-kicker">Có thể bạn quan tâm</p><h2 id="related-jobs-heading">Việc làm liên quan</h2></div><div class="job-list">${relatedJobs.length ? relatedJobs.map((relatedJob) => renderJobCard(relatedJob, companiesById)).join('') : '<div class="empty-state"><h2>Chưa có việc làm liên quan</h2><p>Khám phá thêm các vị trí đang tuyển dụng.</p></div>'}</div></section>`;

		if (getCompanyLogoUrl(company)) {
			app.querySelectorAll('.job-detail-heading .company-logo, .company-panel__identity .company-logo').forEach((placeholder) => {
				const logoFragment = document.createRange().createContextualFragment(renderCompanyLogo(company));
				placeholder.replaceWith(logoFragment.firstElementChild);
			});
		}

		const saveButton = app.querySelector('#save-job-button');
		saveButton.classList.add('button--heart');
		saveButton.setAttribute('aria-label', isSaved ? 'Bỏ lưu việc làm' : 'Lưu việc làm');
		saveButton.innerHTML = `<span class="heart-icon" aria-hidden="true">${isSaved ? '♥' : '♡'}</span><span class="heart-label">${isSaved ? 'Đã lưu việc làm' : 'Lưu việc làm'}</span>`;

		saveButton.addEventListener('click', (event) => {
			const button = event.currentTarget;
			const currentSavedJobs = window.Store.get('savedJobs', []);
			const nextSavedJobs = Array.isArray(currentSavedJobs) ? currentSavedJobs : [];
			const saved = nextSavedJobs.includes(job.id);
			const updatedSavedJobs = saved ? nextSavedJobs.filter((id) => id !== job.id) : [...nextSavedJobs, job.id];

			window.Store.set('savedJobs', updatedSavedJobs);
			button.setAttribute('aria-pressed', String(!saved));
			button.setAttribute('aria-label', saved ? 'Lưu việc làm' : 'Bỏ lưu việc làm');
			button.classList.toggle('is-saved', !saved);
			button.querySelector('.heart-icon').textContent = saved ? '♡' : '♥';
			button.querySelector('.heart-label').textContent = saved ? 'Lưu việc làm' : 'Đã lưu việc làm';
			window.showToast(saved ? 'Đã bỏ lưu việc làm.' : 'Đã lưu việc làm.', 'success');
		});

		app.querySelector('#apply-job-button').addEventListener('click', () => {
			const user = getCurrentUser();
			if (!user || user.role !== 'candidate') {
				window.showToast('Vui lòng đăng nhập bằng tài khoản ứng viên để ứng tuyển.', 'warning');
				return;
			}

			const applications = window.Store.get('applications', []);
			const applicationList = Array.isArray(applications) ? applications : [];
			const alreadyApplied = applicationList.some((application) => application.jobId === job.id && application.candidateId === user.id);
			if (alreadyApplied) {
				window.showToast('Bạn đã ứng tuyển vị trí này rồi.', 'warning');
				return;
			}

			const existingForm = app.querySelector('#application-form');
			if (existingForm) {
				existingForm.closest('#application-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
				existingForm.elements.namedItem('name').focus();
				return;
			}

			const template = document.querySelector('#application-form-template');
			const formSection = template.content.cloneNode(true);
			const detailContent = app.querySelector('.job-detail-content');
			detailContent.append(formSection);
			const form = detailContent.querySelector('#application-form');
			bindApplicationForm(form, job, user);
			detailContent.querySelector('#application-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
		});
	}

	function initializeSharedLayout() {
		document.addEventListener('error', (event) => {
			const image = event.target;
			if (!(image instanceof HTMLImageElement) || !image.classList.contains('company-logo-image')) return;

			const fallback = document.createElement('span');
			fallback.className = 'company-logo';
			fallback.setAttribute('aria-hidden', 'true');
			fallback.textContent = image.dataset.initials || 'DN';
			image.replaceWith(fallback);
		}, true);

		const headerTarget = document.querySelector('#site-header');
		const footerTarget = document.querySelector('#site-footer');

		initializeSupportContact();

		if (headerTarget) {
			headerTarget.innerHTML = renderNavbar();
			const header = headerTarget.querySelector('.site-header');
			const updateContentOffset = () => {
				document.body.style.paddingTop = `${header.offsetHeight}px`;
			};

			updateContentOffset();
			if ('ResizeObserver' in window) {
				new window.ResizeObserver(updateContentOffset).observe(header);
			} else {
				window.addEventListener('resize', updateContentOffset);
			}
		}

		if (footerTarget) footerTarget.innerHTML = renderFooter();

		const logoutButton = document.querySelector('#logout-button');
		logoutButton?.addEventListener('click', () => {
			window.Store.remove('currentUser');
			window.showToast('Bạn đã đăng xuất thành công.', 'success');
			window.setTimeout(() => window.location.assign('index.html'), 250);
		});

		const searchForm = document.querySelector('#job-search-form');
		searchForm?.addEventListener('submit', handleSearch);

		if (document.querySelector('#recent-job-list')) renderHomePage();
		if (document.querySelector('#jobs-app')) initializeJobsPage();
		if (document.querySelector('#job-detail-app')) initializeJobDetailPage();
		if (document.querySelector('#profile-app')) initializeProfilePage();
		if (document.querySelector('#employer-app')) initializeEmployerPage();
		if (document.querySelector('#admin-app')) initializeAdminPage();
	}

	window.renderNavbar = renderNavbar;
	window.renderFooter = renderFooter;
	window.ResumeStore = { save: saveResumeFile, get: getResumeFile, remove: deleteResumeFile };
	document.addEventListener('DOMContentLoaded', initializeSharedLayout);
})();