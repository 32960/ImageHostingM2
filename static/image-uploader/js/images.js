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
    const pageInfo = document.getElementById('page-info');
    const totalPageInfo = document.getElementById('total_pages');

    function getPageParams() {
        const params = new URLSearchParams(window.location.search);
        let page = params.get('page') ? params.get('page') : 1;
//        console.log('GETPARAMSpage', page)
        let page_size = params.get('page_size') ? params.get('page_size') : 5;
//        console.log('GETPARAMSpage_size', page_size)
//        history.pushState({}, '', `?page=${page}&page_size=${page_size}`);
        return [page, page_size]
    }

    function goToPage(page, page_size) {
//        console.log('HISTORYpage', page)
//        console.log('HISTORYpage_size', page_size)
        history.pushState({}, '', `?page=${page}&page_size=${page_size}`);
        displayFiles(page, page_size);
    }

    async function fetchData(page, page_size) {
        const result = await fetch(`/get_images/?page=${page}&page_size=${page_size}`)
        if (!result.ok) {
            throw new Error(`Ошибка: ${result.status}`);
        }
        const data = await result.json();

        return data;
        }


    function setPageInfo(page, page_size) {
//        console.log('page', page)
//        console.log('page_size', page_size)
        fetchData(page, page_size).then(data => {
            nextButton.disabled = false;
            prevButton.disabled = false;
            let total_items = data.total_items
//            console.log('total_items', total_items)
            let page = data.page
//            console.log('page', page)
            let page_size = data.page_size
//            console.log('page_size', page_size)
            let total_pages = data.total_pages
//            console.log('total_pages', total_pages)
            if (page > total_pages) {
                let page = Number(page) - 1;
//                console.log('page > total_pages', page)
                setPageInfo(page, page_size)
                nextButton.disabled = true;
            } else if (page == total_pages) {
//                console.log('page = total_pages', page)
                nextButton.disabled = true;
            } else if (page == 1) {
//                console.log('page = 1', page)
                prevButton.disabled = true;
            }
//            } else if (page < 1) {
//                let page = Number(page) + 1;
////                console.log('page < 1', page)
//                setPageInfo(page, page_size)
//                prevButton.disabled = true;
//            }
            if (total_items > 0) {
                pageInfo.textContent = `Страница ${page} из ${total_pages}`;
                totalPageInfo.textContent = ` на странице ${page_size} изображений, из ${total_items} всего.`
            } else {
                let [page, page_size] = getPageParams();
                pageInfo.textContent = `Страница ${page} из ...`;
                totalPageInfo.textContent = `на странице ${page_size} изображений, из ...`
            }
            console.log('5page', page)
            console.log('5page_size', page_size)
            goToPage(page, page_size)
//            getPageParams()
            displayFiles(page, page_size)
        })
    }

    async function displayFiles(page, page_size){
        const data = await fetchData(page, page_size);
        const images = data.items;
        if (images.length !== 0) {
            // Поскольку изображения есть, значит "No images uploaded yet" не показываем
            prompt.style.display = 'none';
            // делаем div с табличкой изображений грид контейнером
            filesContainer.style.display = 'grid';
//            filesContainer.style.gridTemplateColumns = 'auto-fit';
            // получаем список изображений
            const list = document.getElementById('file-list');
            // очищаем содержимое div с id = "file-list" то есть список изображений
            list.innerHTML = '';
            //Проходим циклом по массиву images
            images.forEach((fileData, index) => {
                // создаем элемент div
                const fileItem = document.createElement('div');
                // присваиваем элементу имя класса
                fileItem.className = 'file-list-item';
                //присваиваем элементу содержимое:
                // TODO: Исправить чтобы отображалось нормальное название файла и оно было ссылкой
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
//            setPageInfo(page, page_size);
        }

        else{
            filesContainer.style.display = 'none';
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
            const params = new URLSearchParams(window.location.search);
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
            console.log(data);
            if (currentUploadInput) {
                 currentUploadInput.value = data.url;
            }

        } catch (error) {
            console.error('Error during upload:', error);
        }
    };

    const updateTabStyles = (isImagesPage) => {
        let [page, page_size] = getPageParams();
        selectPageSize.value = page_size;
        goToPage(page, page_size);
        if (isImagesPage) {
            uploadTab.classList.remove('upload__tab--active');
            imagesTab.classList.add('upload__tab--active');
            uploadForm.style.display = 'none';
            filesWrapper.style.display = 'flex';
            setPageInfo(page, page_size)
//            displayFiles(page, page_size);
        } else {
            imagesTab.classList.remove('upload__tab--active');
            uploadTab.classList.add('upload__tab--active');
            uploadForm.style.display = 'flex';
            filesWrapper.style.display = 'none';
            setPageInfo(page, page_size)
//            displayFiles(page, page_size);
        }
    };

    imagesTab.addEventListener('click', () => {
        updateTabStyles(true);
    })
    uploadTab.addEventListener('click', () => {
        updateTabStyles(false);
    })
    selectPageSize.addEventListener('change', function() {
        let [page, page_size] = getPageParams()
        newPageSize = this.value
        goToPage(page, newPageSize)
    });

    // При клике на кнопку "Следующая страница":
    nextButton.addEventListener('click', () => {
        let [page, page_size] = getPageParams();
        const nextPage = Number(page) + 1;
        setPageInfo(nextPage, page_size);
    });

    prevButton.addEventListener('click', () => {
        let [page, page_size] = getPageParams();
        let prevPage = Number(page) - 1;
        if (prevPage <= 0) {
            prevPage = Number(page) + 1
        }
        setPageInfo(prevPage, page_size);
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