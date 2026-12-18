(function () {
  'use strict';

  // Dữ liệu mẫu của doanh nghiệp dùng để hiển thị danh sách việc làm.
  const companies = [
    { id: 'company-01', name: 'FPT Software', initials: 'FPT', location: 'Hà Nội', industry: 'Công nghệ thông tin', website: 'https://fptsoftware.com', logoUrl: 'images/FPT.png' },
    { id: 'company-02', name: 'VNG Corporation', initials: 'VNG', location: 'TP. Hồ Chí Minh', industry: 'Công nghệ thông tin', website: 'https://vng.com.vn', logoUrl: 'images/VNG.png' },
    { id: 'company-03', name: 'Shopee Việt Nam', initials: 'SP', location: 'TP. Hồ Chí Minh', industry: 'Thương mại điện tử', website: 'https://careers.shopee.vn', logoUrl: 'images/Shopee.jpg' },
    { id: 'company-04', name: 'MoMo', initials: 'MM', location: 'TP. Hồ Chí Minh', industry: 'Tài chính - Công nghệ', website: 'https://momo.careers' },
    { id: 'company-05', name: 'Viettel Digital', initials: 'VT', location: 'Hà Nội', industry: 'Viễn thông', website: 'https://viettel.com.vn', logoUrl: 'images/Viettel.png' },
    { id: 'company-06', name: 'Tiki', initials: 'TK', location: 'TP. Hồ Chí Minh', industry: 'Thương mại điện tử', website: 'https://tiki.vn' },
    { id: 'company-07', name: 'KMS Technology', initials: 'KMS', location: 'TP. Hồ Chí Minh', industry: 'Công nghệ thông tin', website: 'https://kms-technology.com' },
    { id: 'company-08', name: 'Vietcombank', initials: 'VCB', location: 'Hà Nội', industry: 'Ngân hàng', website: 'https://vietcombank.com.vn' }
  ];

  // Mật khẩu dưới đây chỉ phục vụ đồ án chạy tại trình duyệt, không dùng cho tài khoản thật.
  const users = [
    { id: 'user-admin', name: 'Quản trị viên', email: 'admin@jobhub.vn', password: 'Admin@123', role: 'admin', roleLabel: 'Quản trị viên' },
    { id: 'user-employer', name: 'Nhà tuyển dụng mẫu', email: 'employer@jobhub.vn', password: 'Employer@123', role: 'employer', roleLabel: 'Nhà tuyển dụng', companyId: 'company-01' },
    { id: 'user-candidate', name: 'Ứng viên mẫu', email: 'candidate@jobhub.vn', password: 'Candidate@123', role: 'candidate', roleLabel: 'Ứng viên' }
  ];

  // Mỗi việc làm tham chiếu công ty bằng companyId để tránh lặp thông tin doanh nghiệp.
  const jobs = [
    { id: 'job-01', title: 'Frontend Developer', companyId: 'company-01', location: 'Hà Nội', salary: '20 - 35 triệu', type: 'Toàn thời gian', experience: '2 năm', category: 'Công nghệ thông tin', postedAt: '2026-11-28', featured: true },
    { id: 'job-02', title: 'Backend Developer (Java)', companyId: 'company-01', location: 'Đà Nẵng', salary: '18 - 32 triệu', type: 'Toàn thời gian', experience: '2 năm', category: 'Công nghệ thông tin', postedAt: '2026-11-26', featured: false },
    { id: 'job-03', title: 'Product Designer (UI/UX)', companyId: 'company-02', location: 'TP. Hồ Chí Minh', salary: '18 - 30 triệu', type: 'Toàn thời gian', experience: '2 năm', category: 'Thiết kế', postedAt: '2026-11-25', featured: true },
    { id: 'job-04', title: 'Data Analyst', companyId: 'company-02', location: 'TP. Hồ Chí Minh', salary: '15 - 25 triệu', type: 'Toàn thời gian', experience: '1 năm', category: 'Phân tích dữ liệu', postedAt: '2026-11-24', featured: false },
    { id: 'job-05', title: 'Chuyên viên Marketing', companyId: 'company-03', location: 'TP. Hồ Chí Minh', salary: '14 - 22 triệu', type: 'Toàn thời gian', experience: '2 năm', category: 'Marketing', postedAt: '2026-11-23', featured: true },
    { id: 'job-06', title: 'Business Development Executive', companyId: 'company-03', location: 'Hà Nội', salary: '12 - 20 triệu', type: 'Toàn thời gian', experience: '1 năm', category: 'Kinh doanh', postedAt: '2026-11-22', featured: false },
    { id: 'job-07', title: 'iOS Developer', companyId: 'company-04', location: 'TP. Hồ Chí Minh', salary: '25 - 40 triệu', type: 'Toàn thời gian', experience: '3 năm', category: 'Công nghệ thông tin', postedAt: '2026-11-21', featured: true },
    { id: 'job-08', title: 'Chuyên viên chăm sóc khách hàng', companyId: 'company-04', location: 'TP. Hồ Chí Minh', salary: '10 - 16 triệu', type: 'Toàn thời gian', experience: 'Không yêu cầu', category: 'Dịch vụ khách hàng', postedAt: '2026-11-20', featured: false },
    { id: 'job-09', title: 'Kỹ sư Cloud', companyId: 'company-05', location: 'Hà Nội', salary: '22 - 38 triệu', type: 'Toàn thời gian', experience: '3 năm', category: 'Công nghệ thông tin', postedAt: '2026-11-19', featured: true },
    { id: 'job-10', title: 'Chuyên viên phân tích nghiệp vụ', companyId: 'company-05', location: 'Đà Nẵng', salary: '16 - 26 triệu', type: 'Toàn thời gian', experience: '2 năm', category: 'Phân tích nghiệp vụ', postedAt: '2026-11-18', featured: false },
    { id: 'job-11', title: 'QA Engineer', companyId: 'company-06', location: 'TP. Hồ Chí Minh', salary: '16 - 28 triệu', type: 'Toàn thời gian', experience: '2 năm', category: 'Công nghệ thông tin', postedAt: '2026-11-17', featured: true },
    { id: 'job-12', title: 'Nhân viên vận hành kho', companyId: 'company-06', location: 'Bình Dương', salary: '9 - 14 triệu', type: 'Toàn thời gian', experience: 'Không yêu cầu', category: 'Vận hành', postedAt: '2026-11-16', featured: false },
    { id: 'job-13', title: 'Full-stack Developer', companyId: 'company-07', location: 'TP. Hồ Chí Minh', salary: '22 - 36 triệu', type: 'Toàn thời gian', experience: '3 năm', category: 'Công nghệ thông tin', postedAt: '2026-11-15', featured: true },
    { id: 'job-14', title: 'Technical Writer', companyId: 'company-07', location: 'TP. Hồ Chí Minh', salary: '14 - 22 triệu', type: 'Bán thời gian', experience: '1 năm', category: 'Biên tập nội dung', postedAt: '2026-11-14', featured: false },
    { id: 'job-15', title: 'Chuyên viên quan hệ khách hàng', companyId: 'company-08', location: 'Hà Nội', salary: '13 - 20 triệu', type: 'Toàn thời gian', experience: '1 năm', category: 'Tài chính - Ngân hàng', postedAt: '2026-11-13', featured: true },
    { id: 'job-16', title: 'Chuyên viên kiểm toán nội bộ', companyId: 'company-08', location: 'TP. Hồ Chí Minh', salary: '18 - 28 triệu', type: 'Toàn thời gian', experience: '3 năm', category: 'Tài chính - Ngân hàng', postedAt: '2026-11-12', featured: false },
    { id: 'job-17', title: 'Thực tập sinh tuyển dụng', companyId: 'company-01', location: 'Hà Nội', salary: '3 - 5 triệu', type: 'Thực tập', experience: 'Không yêu cầu', category: 'Nhân sự', postedAt: '2026-11-11', featured: false },
    { id: 'job-18', title: 'Content Creator', companyId: 'company-03', location: 'TP. Hồ Chí Minh', salary: '12 - 18 triệu', type: 'Toàn thời gian', experience: '1 năm', category: 'Marketing', postedAt: '2026-11-10', featured: false },
    { id: 'job-19', title: 'Machine Learning Engineer', companyId: 'company-02', location: 'TP. Hồ Chí Minh', salary: '28 - 45 triệu', type: 'Toàn thời gian', experience: '3 năm', category: 'Công nghệ thông tin', postedAt: '2026-11-09', featured: true },
    { id: 'job-20', title: 'Chuyên viên truyền thông nội bộ', companyId: 'company-05', location: 'Hà Nội', salary: '14 - 22 triệu', type: 'Toàn thời gian', experience: '2 năm', category: 'Truyền thông', postedAt: '2026-11-08', featured: false }
  ];

  // Nội dung chi tiết mẫu được dùng chung theo ngành để dễ cập nhật, không lặp lại ở từng tin.
  const jobContentByCategory = {
    'Công nghệ thông tin': {
      description: 'Tham gia xây dựng, vận hành và cải tiến sản phẩm công nghệ; phối hợp với các thành viên liên quan để đưa giải pháp ổn định, dễ sử dụng vào thực tế.',
      requirements: ['Kinh nghiệm phù hợp: {experience}.', 'Có nền tảng chuyên môn phù hợp với vị trí và khả năng tự học công nghệ mới.', 'Tư duy phân tích, làm việc nhóm và chủ động trao đổi trong quá trình thực hiện.'],
      benefits: ['Thu nhập tham khảo: {salary}.', 'Hình thức làm việc: {type} tại {location}.', 'Cơ hội tham gia các sản phẩm và dự án công nghệ thực tế.']
    },
    'Thiết kế': {
      description: 'Nghiên cứu nhu cầu người dùng và chuyển hóa thành giải pháp thiết kế rõ ràng, nhất quán; phối hợp với nhóm sản phẩm để hoàn thiện trải nghiệm trên các điểm chạm.',
      requirements: ['Kinh nghiệm phù hợp: {experience}.', 'Có tư duy thị giác, hiểu nguyên tắc thiết kế lấy người dùng làm trung tâm.', 'Biết trình bày ý tưởng và tiếp nhận phản hồi để hoàn thiện phương án.'],
      benefits: ['Thu nhập tham khảo: {salary}.', 'Hình thức làm việc: {type} tại {location}.', 'Có cơ hội phát triển hồ sơ năng lực qua sản phẩm thực tế.']
    },
    'Phân tích dữ liệu': {
      description: 'Thu thập, làm sạch và phân tích dữ liệu để tìm ra xu hướng hữu ích; trình bày kết quả dưới dạng báo cáo giúp các nhóm liên quan đưa ra quyết định.',
      requirements: ['Kinh nghiệm phù hợp: {experience}.', 'Có tư duy logic, cẩn thận khi kiểm tra và diễn giải dữ liệu.', 'Có khả năng trình bày phát hiện một cách mạch lạc, dễ hiểu.'],
      benefits: ['Thu nhập tham khảo: {salary}.', 'Hình thức làm việc: {type} tại {location}.', 'Được tiếp cận dữ liệu và bài toán vận hành thực tế.']
    },
    'Marketing': {
      description: 'Lên kế hoạch và triển khai hoạt động tiếp thị theo mục tiêu của doanh nghiệp; theo dõi hiệu quả chiến dịch và phối hợp với các nhóm để cải thiện kết quả.',
      requirements: ['Kinh nghiệm phù hợp: {experience}.', 'Có khả năng lập kế hoạch, viết nội dung hoặc phối hợp triển khai chiến dịch.', 'Chủ động theo dõi số liệu và đề xuất cách cải thiện hiệu quả.'],
      benefits: ['Thu nhập tham khảo: {salary}.', 'Hình thức làm việc: {type} tại {location}.', 'Cơ hội thực hành chiến dịch đa kênh và phát triển chuyên môn.']
    },
    'Kinh doanh': {
      description: 'Tìm hiểu nhu cầu khách hàng, giới thiệu giải pháp phù hợp và xây dựng quan hệ hợp tác lâu dài; cập nhật tiến độ để đạt mục tiêu kinh doanh của nhóm.',
      requirements: ['Kinh nghiệm phù hợp: {experience}.', 'Giao tiếp rõ ràng, biết lắng nghe và xử lý tình huống với khách hàng.', 'Có tinh thần trách nhiệm và theo sát mục tiêu công việc.'],
      benefits: ['Thu nhập tham khảo: {salary}.', 'Hình thức làm việc: {type} tại {location}.', 'Cơ hội rèn luyện kỹ năng đàm phán và phát triển khách hàng.']
    },
    'Dịch vụ khách hàng': {
      description: 'Tiếp nhận câu hỏi và hỗ trợ khách hàng qua các kênh phù hợp; ghi nhận vấn đề, phối hợp xử lý và góp phần nâng cao chất lượng dịch vụ.',
      requirements: ['Kinh nghiệm phù hợp: {experience}.', 'Giao tiếp lịch sự, kiên nhẫn và có khả năng giải thích thông tin rõ ràng.', 'Có trách nhiệm theo dõi yêu cầu đến khi được xử lý.'],
      benefits: ['Thu nhập tham khảo: {salary}.', 'Hình thức làm việc: {type} tại {location}.', 'Được hướng dẫn quy trình và rèn luyện kỹ năng chăm sóc khách hàng.']
    },
    'Phân tích nghiệp vụ': {
      description: 'Làm việc với các bên liên quan để tìm hiểu quy trình và yêu cầu; chuyển hóa nhu cầu thành tài liệu rõ ràng, hỗ trợ nhóm triển khai và kiểm tra giải pháp.',
      requirements: ['Kinh nghiệm phù hợp: {experience}.', 'Có khả năng đặt câu hỏi, phân tích quy trình và ghi chép yêu cầu.', 'Giao tiếp tốt với cả nhóm chuyên môn và nhóm nghiệp vụ.'],
      benefits: ['Thu nhập tham khảo: {salary}.', 'Hình thức làm việc: {type} tại {location}.', 'Được tham gia các dự án cải tiến quy trình thực tế.']
    },
    'Vận hành': {
      description: 'Thực hiện và theo dõi các công việc vận hành theo quy trình; phối hợp với các bộ phận để bảo đảm tiến độ, độ chính xác và chất lượng dịch vụ.',
      requirements: ['Kinh nghiệm phù hợp: {experience}.', 'Cẩn thận, có trách nhiệm và tuân thủ hướng dẫn an toàn, quy trình.', 'Sẵn sàng phối hợp cùng đồng nghiệp để xử lý công việc phát sinh.'],
      benefits: ['Thu nhập tham khảo: {salary}.', 'Hình thức làm việc: {type} tại {location}.', 'Được hướng dẫn quy trình và đào tạo nghiệp vụ tại nơi làm việc.']
    },
    'Biên tập nội dung': {
      description: 'Nghiên cứu chủ đề, biên tập nội dung theo mục tiêu và giọng điệu thương hiệu; kiểm tra độ chính xác, tính nhất quán trước khi xuất bản.',
      requirements: ['Kinh nghiệm phù hợp: {experience}.', 'Viết tiếng Việt rõ ràng, có khả năng biên tập và kiểm tra lỗi.', 'Biết sắp xếp công việc và tiếp nhận góp ý để cải thiện nội dung.'],
      benefits: ['Thu nhập tham khảo: {salary}.', 'Hình thức làm việc: {type} tại {location}.', 'Cơ hội xây dựng sản phẩm nội dung đa dạng theo lĩnh vực.']
    },
    'Tài chính - Ngân hàng': {
      description: 'Hỗ trợ nghiệp vụ tài chính, ngân hàng theo quy định và quy trình nội bộ; kiểm tra hồ sơ, tư vấn khách hàng hoặc phân tích thông tin theo yêu cầu vị trí.',
      requirements: ['Kinh nghiệm phù hợp: {experience}.', 'Cẩn thận với số liệu và có ý thức bảo mật thông tin.', 'Có khả năng giao tiếp, phối hợp và tuân thủ quy trình nghiệp vụ.'],
      benefits: ['Thu nhập tham khảo: {salary}.', 'Hình thức làm việc: {type} tại {location}.', 'Cơ hội phát triển kiến thức nghiệp vụ trong lĩnh vực tài chính.']
    },
    'Nhân sự': {
      description: 'Hỗ trợ các hoạt động nhân sự theo kế hoạch, phối hợp với ứng viên và các phòng ban; cập nhật hồ sơ, lịch làm việc và thông tin tuyển dụng.',
      requirements: ['Kinh nghiệm phù hợp: {experience}.', 'Giao tiếp tốt, cẩn thận khi xử lý hồ sơ và dữ liệu cá nhân.', 'Có tinh thần hỗ trợ và khả năng sắp xếp nhiều đầu việc.'],
      benefits: ['Thu nhập tham khảo: {salary}.', 'Hình thức làm việc: {type} tại {location}.', 'Cơ hội tìm hiểu quy trình tuyển dụng và quản trị nhân sự.']
    },
    'Truyền thông': {
      description: 'Lên kế hoạch và triển khai nội dung truyền thông phù hợp với từng nhóm đối tượng; phối hợp tổ chức hoạt động và theo dõi phản hồi để cải thiện thông điệp.',
      requirements: ['Kinh nghiệm phù hợp: {experience}.', 'Có khả năng viết, lập kế hoạch và phối hợp triển khai hoạt động.', 'Chủ động, linh hoạt và chú ý tính nhất quán của thông tin.'],
      benefits: ['Thu nhập tham khảo: {salary}.', 'Hình thức làm việc: {type} tại {location}.', 'Cơ hội tham gia các hoạt động truyền thông nội bộ thực tế.']
    }
  };

  const seededJobs = jobs.map((job) => {
    const content = jobContentByCategory[job.category] || jobContentByCategory['Công nghệ thông tin'];
    const applyJobValues = (value) => value.replace(/\{(experience|salary|type|location)\}/g, (_, key) => job[key] || 'Đang cập nhật');

    return {
      ...job,
      description: content.description,
      requirements: content.requirements.map(applyJobValues),
      benefits: content.benefits.map(applyJobValues)
    };
  });

  // Store cung cấp thao tác JSON thống nhất và không làm vỡ trang khi bộ nhớ bị chặn.
  const Store = {
    get(key, fallback = null) {
      try {
        const value = window.localStorage.getItem(key);
        return value === null ? fallback : JSON.parse(value);
      } catch (error) {
        console.error('Không thể đọc dữ liệu localStorage:', error);
        return fallback;
      }
    },

    set(key, value) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (error) {
        console.error('Không thể lưu dữ liệu localStorage:', error);
        return false;
      }
    },

    remove(key) {
      try {
        window.localStorage.removeItem(key);
        return true;
      } catch (error) {
        console.error('Không thể xóa dữ liệu localStorage:', error);
        return false;
      }
    },

    initialize() {
      const storedCompanies = this.get('companies');
      if (storedCompanies === null) {
        this.set('companies', companies);
      } else if (Array.isArray(storedCompanies)) {
        const defaultsById = new Map(companies.map((company) => [company.id, company]));
        const upgradedCompanies = storedCompanies.map((company) => {
          const defaults = defaultsById.get(company.id);
          if (!defaults || company.logoUrl) return company;
          return { ...defaults, ...company, logoUrl: defaults.logoUrl || '' };
        });

        if (upgradedCompanies.some((company, index) => company !== storedCompanies[index])) {
          this.set('companies', upgradedCompanies);
        }
      }
      const storedJobs = this.get('jobs');
      if (storedJobs === null) {
        this.set('jobs', seededJobs);
      } else if (Array.isArray(storedJobs)) {
        const defaultsById = new Map(seededJobs.map((job) => [job.id, job]));
        const upgradedJobs = storedJobs.map((job) => {
          const defaults = defaultsById.get(job.id);
          if (!defaults) return job;

          const needsDetails = !job.description
            || !Array.isArray(job.requirements)
            || !job.requirements.length
            || !Array.isArray(job.benefits)
            || !job.benefits.length;
          if (!needsDetails) return job;

          return {
            ...defaults,
            ...job,
            description: job.description || defaults.description,
            requirements: Array.isArray(job.requirements) && job.requirements.length ? job.requirements : defaults.requirements,
            benefits: Array.isArray(job.benefits) && job.benefits.length ? job.benefits : defaults.benefits
          };
        });

        if (upgradedJobs.some((job, index) => job !== storedJobs[index])) this.set('jobs', upgradedJobs);
      }
      if (this.get('users') === null) this.set('users', users);
    }
  };

  // Hiển thị thông báo an toàn bằng textContent, không chèn nội dung HTML từ người dùng.
  function showToast(message, type = 'success', duration = 3000) {
    let container = document.querySelector('.toast-container');

    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      container.setAttribute('role', 'status');
      container.setAttribute('aria-live', 'polite');
      document.body.append(container);
    }

    const toast = document.createElement('div');
    const messageElement = document.createElement('p');
    const closeButton = document.createElement('button');
    const allowedTypes = ['success', 'error', 'warning'];

    toast.className = `toast toast--${allowedTypes.includes(type) ? type : 'success'}`;
    messageElement.className = 'toast__message';
    messageElement.textContent = String(message);
    closeButton.className = 'toast__close';
    closeButton.type = 'button';
    closeButton.setAttribute('aria-label', 'Đóng thông báo');
    closeButton.textContent = '×';
    closeButton.addEventListener('click', () => toast.remove());
    toast.append(messageElement, closeButton);
    container.append(toast);

    window.requestAnimationFrame(() => toast.classList.add('is-visible'));
    window.setTimeout(() => {
      toast.classList.remove('is-visible');
      window.setTimeout(() => toast.remove(), 200);
    }, Math.max(1000, duration));
  }

  Store.initialize();
  window.Store = Store;
  window.showToast = showToast;
})();