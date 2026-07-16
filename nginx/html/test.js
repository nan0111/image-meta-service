document.getElementById('uploadBtn').addEventListener('click', uploadImage);

async function uploadImage() {
    const fileInput = document.getElementById('fileInput');
    const statusDiv = document.getElementById('status');
    if (!fileInput.files[0]) return alert('Select a file');

    const formData = new FormData();
    formData.append('image', fileInput.files[0]);

    statusDiv.innerText = 'Uploading...';
    try {
        const res = await fetch('/api/images', { method: 'POST', body: formData });
        const text = await res.text();
        let data;
        try {
            data = JSON.parse(text);
        } catch (e) {
            throw new Error('ファイルMAXサイズを超えたか、他のエラーが発生しました。');
        }
        if (!data.imageId) throw new Error('No imageId: ' + JSON.stringify(data));
        
        pollStatus(data.imageId);
    } catch (e) {
        statusDiv.innerText = 'Error: ' + e.message;
    }
}

async function pollStatus(imageId) {
    const statusDiv = document.getElementById('status');
    const interval = setInterval(async () => {
        try {
            const res = await fetch('/api/images/' + imageId);
            const text = await res.text();
            let data;
            try {
                data = JSON.parse(text);
            } catch (e) {
                throw new Error('ファイルMAXサイズを超えたか、ファイルエラーを検知しました。');
            }
            statusDiv.innerText = 'Status: ' + data.status;
            if (data.status === 'COMPLETED' || data.status === 'FAILED') {
                clearInterval(interval);
                if (data.status === 'COMPLETED') {
                    const link = document.createElement('a');
                    link.href = '/api/images/' + imageId;
                    link.innerText = 'View Image Details';
                    link.target = '_blank';
                    link.style.display = 'block';
                    link.style.marginTop = '10px';
                    statusDiv.appendChild(link);
                }
            }
        } catch (e) {
            statusDiv.innerText = 'Polling Error: ' + e.message;
        }
    }, 1000);
}
