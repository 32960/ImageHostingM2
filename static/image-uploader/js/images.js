document.addEventListener('DOMContentLoaded', () => {

    const fileListWrapper = document.getElementById('file-list-wrapper');
    const uploadRedirectButton = document.getElementById('upload-tab-btn');
    const fileUpload = document.getElementById('file-upload');
//    const imagesButton = document.getElementById('images-tab-btn');
    const dropzone = document.querySelector('.upload__dropzone');
    const currentUploadInput = document.querySelector('.upload__input');
    const copyButton = document.querySelector('.upload__copy');
    const imagesTab = document.getElementById('images-tab-btn');
    const uploadTab = document.getElementById('upload-tab-btn');
    const uploadForm = document.getElementById('upload-form');
    const filesWrapper = document.getElementById('file-list-wrapper');
    const prompt = document.querySelector('.no__content__prompt');
    const filesContainer = document.querySelector('.file-list-container');
    const deleteButton = document.querySelector('.delete-btn');
    const prevButton = document.getElementById('prev-btn');
    const nextButton = document.getElementById('next-btn');
    const currentPage = document.getElementById('prev-btn');
    const selectPageSize = document.querySelector('#page-size');
    const paginationControls = document.querySelector('.pagination-controls');
    const pageInfo = document.getElementById('page-info');
    const totalPageInfo = document.getElementById('total-pages');

    function getPageParams() {
        const params = new URLSearchParams(window.location.search);
        let page = params.get('page') ? params.get('page') : 1;
        let page_size = params.get('page_size') ? params.get('page_size') : 5;
        return [page, page_size]
    }


    function goToPage(page, page_size) {
        history.pushState({}, '', `?page=${page}&page_size=${page_size}`);
    }


    async function fetchData(page, page_size) {
        console.log('JJJJJJJ page', page);
        console.log('KKKKKKK page_size', page_size);
        const result = await fetch(`/get_images/?page=${page}&page_size=${page_size}`)
        if (!result.ok) {
            throw new Error(`Ошибка: ${result.status}`);
        }
        const data = await result.json();

        return data;
        }


    async function validateData(page, page_size) {
        console.log('HHHHHHH page', page);
        console.log('IIIIIII page_size', page_size);
        nextButton.disabled = false;
        prevButton.disabled = false;
        const allowedPageSize = [5, 10, 20]
//        if (!page_size in [5, 10, 20]) {
        if (!allowedPageSize.includes(Number(page_size))) {
            page_size = 5;
            console.log('IfIfIfIfIfIfIf page_size', page_size);
        };
        if (page <= 1) {
            prevButton.disabled = true;
            page = 1;
        };
        let data = await fetchData(page, page_size)
        console.log('LLLLLL page', page);
        console.log('MMMMMM page_size', page_size);
        let new_page = data.page;
        console.log('new_page', new_page);
        let new_page_size = data.page_size;
        console.log('new_page_size', new_page_size);
        let total_pages = data.total_pages;
        console.log('total_pages', total_pages);
        if (total_pages != 0) {
            if (new_page >= total_pages) {
                nextButton.disabled = true;
                data = await fetchData(total_pages, new_page_size);
                console.log('NNNNNNN page', page);
                console.log('OOOOOOO page_size', page_size);
                new_page = data.page;
                new_page_size = data.page_size;
            }
        } else {
            total_pages = 1;
        };
        goToPage(new_page, new_page_size)
        return [data, new_page, new_page_size];
    }


    async function setPageInfo(page, page_size) {
        console.log('EEEEEEE page', page);
        console.log('FFFFFFF page_size', page_size);
        let [data, new_page, new_page_size] = await validateData(page, page_size);
        let total_items = data.total_items;
        let total_pages = data.total_pages;
        if (total_items > 0) {
            pageInfo.textContent = `Страница ${new_page} из ${total_pages}`;
            totalPageInfo.textContent = ` на странице ${new_page_size} изображений, из ${total_items} всего.`
        } else {
            pageInfo.textContent = `Страница ${new_page} из ...`;
            totalPageInfo.textContent = `на странице ${new_page_size} изображений, из ...`
        }
        return [data, new_page, new_page_size]
    }

    async function displayFiles(page, page_size){
        console.log('CCCCCCC page', page);
        console.log('DDDDDDD page_size', page_size);
        let [data, new_page, new_page_size] = await setPageInfo(page, page_size);
        const images = data.items;
        if (images.length !== 0) {
            prompt.style.display = 'none';
            filesContainer.style.display = 'grid';
            const list = document.getElementById('file-list');
            list.innerHTML = '';
            images.forEach((fileData, index) => {
                const fileItem = document.createElement('div');
                fileItem.className = 'file-list-item';
                fileItem.innerHTML = `
                    <div class="file-col file-col-icon">
                        <span class="file-icon"><img src='/images/${fileData.filename}' alt="file icon"></span>
                    </div>
                    <div class="file-col file-col-name">
                        <span class="file-name">${fileData.filename}</span>
                    </div>
                    <div class="file-col file-col-url"><a href='http://localhost/images/${fileData.filename}' target="_blank">Link</a></div>
                    <div class="file-col file-col-delete">
                        <button class="delete-btn" onclick="fetchDelete('${fileData.filename}')">
                            <img src="/static/image-uploader/img/icon/delete.png" alt="delete icon">
                        </button>
                    </div>
                `;
                list.appendChild(fileItem);
            });

            filesContainer.appendChild(list);
            fileListWrapper.appendChild(filesContainer);
            fileListWrapper.appendChild(paginationControls);
            paginationControls.style.display = 'flex';
        }
        else{
            filesContainer.style.display = 'none';
            paginationControls.style.display = 'none';
            prompt.style.display = 'flex';
        }
    }

//     необходимо объявлять функцию как глобальный объект
        window.fetchDelete = async function (filename){
            console.log('trying to delete ' + filename);
            const result = await fetch(`/delete_image/${filename}`, {
                method: 'DELETE'
            });
            if (result.status !== 204){
                alert("Failed to delete file");
                return;
            }
//            const params = new URLSearchParams(window.location.search);
            let [page, page_size] = getPageParams()
            displayFiles(page, page_size);
            }

    async function handleAndStoreFiles(file){
        if (!file) return;

        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
        const MAX_SIZE_MB = 5;
        const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;

        if (!allowedTypes.includes(file.type) || file.size > MAX_SIZE_BYTES) {
            alert("File type not allowed or file size too large");
            return;
        }
        try {
            const response = await fetch('/upload', {
              method: 'POST',
              headers: {'X-Filename': file.name},
              body: file,
            });
            const data = await response.json();
//            console.log(data);
            if (currentUploadInput) {
                 currentUploadInput.value = data.url;
            }

        } catch (error) {
            console.error('Error during upload:', error);
        }
    };

    const updateTabStyles = (isImagesPage) => {
        let [page, page_size] = getPageParams();
        console.log('AAAAAAA page', page);
        console.log('BBBBBBB page_size', page_size);
        selectPageSize.value = page_size;
        if (isImagesPage) {
            uploadTab.classList.remove('upload__tab--active');
            imagesTab.classList.add('upload__tab--active');
            uploadForm.style.display = 'none';
            filesWrapper.style.display = 'flex';
            displayFiles(page, page_size)
        } else {
            imagesTab.classList.remove('upload__tab--active');
            uploadTab.classList.add('upload__tab--active');
            uploadForm.style.display = 'flex';
            filesWrapper.style.display = 'none';
            displayFiles(page, page_size)
        }
    };

    imagesTab.addEventListener('click', () => {
        updateTabStyles(true);
    })
    uploadTab.addEventListener('click', () => {
        updateTabStyles(false);
    })
    selectPageSize.addEventListener('change', function() {
        let [page, page_size] = getPageParams();
        console.log('page', page);
        console.log(typeof(page));
        console.log('page_size', page_size);
        console.log(typeof(page_size));
//        goToPage(page, page_size);
        newPageSize = this.value;
        console.log('newPageSize', newPageSize);
        displayFiles(page, newPageSize);
    });

    nextButton.addEventListener('click', () => {
        let [page, page_size] = getPageParams();
        const nextPage = Number(page) + 1;
        displayFiles(nextPage, page_size);
    });

    prevButton.addEventListener('click', () => {
        let [page, page_size] = getPageParams();

        let prevPage = Number(page) - 1;
        if (prevPage <= 0) {
            prevPage = Number(prevPage) + 1
        }
        displayFiles(prevPage, page_size);
    });

    if (copyButton && currentUploadInput) {
        copyButton.addEventListener('click', () => {
            const textToCopy = currentUploadInput.value;

            if (textToCopy && textToCopy !== 'https://') {
                navigator.clipboard.writeText(textToCopy).then(() => {
                    copyButton.textContent = 'COPIED!';
                    setTimeout(() => {
                        copyButton.textContent = 'COPY';
                    }, 2000);
                }).catch(err => {
                    console.error('Failed to copy text: ', err);
                });
            }
        });
    }

    fileUpload.addEventListener('change', (event) => {
        handleAndStoreFiles(event.target.files[0]);
        event.target.value = '';
    });

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropzone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
        });
    });

    dropzone.addEventListener('drop', (event) => {
        handleAndStoreFiles(event.dataTransfer.files[0]);
    });

    updateTabStyles();
});