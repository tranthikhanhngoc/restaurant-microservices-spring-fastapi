# Ong check dung luong thuc su da su dung
```bash
docker system df
```
![alt text](image.png)

# No co qua troi block trong lun ,tui gui full powerShell
```bash
PS C:\Users\HP>   
WARNING! This will remove:
  - all stopped containers
  - all networks not used by at least one container
  - all images without at least one container associated to them
  - all build cache

Are you sure you want to continue? [y/N] y
Deleted Containers:
772ed50b8fcb7397282f855b9a5daf2f2d4b1b8f2c3a60c6bbf786a2a8c3e734
3b91333278935c5325f5ee14ae823c13cff2385fcb569d88737a68e323c76bf8
87ad5bdc9ef9064fe15829fce96d352b80445ab346773b4a730c0d87530328da
67ecb10c720a4b5a57a5d1a88ef4a9a16ae7b1f0d07ad33a9a9205ac3a96802b
7ff7b9104a44c5cc5b4cf84fd1c9a516f61c88290dbf768ca803896090e737ae
8d1af5d865d2dea0298468d1a10e13b67672a3eb7b55abdc0bdb81e55596df45
758bab87a1a64a8bc0b3857db66bd535cd58e1fa9a95394a1ab2a72711ad1c02
9194e84b9adc11a46039e040c79f747d616e620614ccbe8e457a949ddf4c4062
a57f8deedc88b4e23dfe9ed9342ddd7c5abf7e7d4e72bfb19738998993ab65d3
739666be9e847c59ab8cda4e9d661dc6d6ccd338a8cd2516e811c3f105d5d40e
1786134a5eff68f5ae57d613dc9878e37a04675e147a8ca33022c567f8353ce3
93413d429dc4138f9b94a7e07efd3465a22f9dbddf14b61a63caac60c297833d
b155e6cad5e48dada0cbcfb81e80ef42773a52667847bb771c87e9363cddac03
a665ca0d69c562901a915e9338665dd265e8fb2e0f426e1df09140d8ac338b28
f5a3d51ad51596e748183f41a099e6dae21e18c644642eb37958747de8847cf0

Deleted Images:
untagged: lvmmt-tonghop-news-service:latest
deleted: sha256:56e4f6ac83bb93e35d408748325ec99d39493d2cfd3ee2b02f17bd33dbac32f1
deleted: sha256:ad922fd06c52e134beb38803b832edfc683fbc7beb98eebf1d9df656ab9d0a74
deleted: sha256:880454e07598fe58f325633b36b848beb91f387110a0138290c51bd05fbe39bc
untagged: lvmmt-tonghop-reservation-service:latest
deleted: sha256:8a4f1bf7446a7adfe692f1eaf316f3c2d6a09474cff5dce20c4fd29df0ae7ae9
deleted: sha256:7fd3742c60a2d73a7764d27671c782022cedffaebdb1604a885d7f371458ffc0
deleted: sha256:de02d99c8dab2e5f39ef911a00eabde1b425b6daaea5b9dd57a39a3a0a6c7e34
untagged: lvmmt-tonghop-hr-service:latest
deleted: sha256:3db3fc2fa0b875c150ea5010d74029f1d49e43e9ce6ee3c05064ff7a37eb9fc2
deleted: sha256:34560fc8f5e1e084ef090fe076adacc79387e3ee9a2ebdedc98c0c99ffa3d6c5
deleted: sha256:bf847f75f17c9b3fc55e7ec43046cf1b7d6a1714e4545a41735a071dbee261f1
untagged: lvmmt-tonghop-menu-service:latest
deleted: sha256:81da063284a3032b580af698c61e83e4545f65cc645dd9c1fadeb8d177e65d07
deleted: sha256:31d5273572d7864e67f53446b2a2c181639b1425e2dbfb3811e83216fbe5896b
deleted: sha256:9aef50ee7467eb0b1625de6ebb57f3fafcbf424bd9eb1f6608979d8d51c90d38
untagged: lvmmt-tonghop-payment-service:latest
deleted: sha256:348cf72f44aaeecdf5ba10784e5cd2483580532db7c9520251f71df28b6323f3
deleted: sha256:f16c926389621590f20ec445ec28e08129c660e12de69f0ad0d20e7867c70225
deleted: sha256:c099687a7b551a13dc5a3364cfdbc6337bc04004846ef99a73a999934694d309
untagged: redis:7-alpine
deleted: sha256:8b81dd37ff027bec4e516d41acfbe9fe2460070dc6d4a4570a2ac5b9d59df065
deleted: sha256:4bfd9eca23339865dc14fe75f6d9ae643f714924623978dd2798f1a673b08f43
deleted: sha256:118dc896ad20e3576c945fb8acc0b928acae4f3f7142e7a4cadd5eb0d6740087
untagged: lvmmt-tonghop-order-service:latest
deleted: sha256:00bed3bdaeb806b4782c0e4f087923396ee7fd9e82761b6d831c652dc98174a6
deleted: sha256:f88b6391d9b0cc6c9cb1e4e7dc5049403325fb7125d1f8d57420486b0c433d99
deleted: sha256:36bf0e3691a313ae1931b76ed85ef666e55af4957a04374a3bbb7907349392cb
untagged: lvmmt-tonghop-review-service:latest
deleted: sha256:c740b35e79c8b1fd7e0e67974dbc92801aaa034b3cf375c3f79283e33789d8ab
deleted: sha256:e42a564b5797856babd19fab64822c181500d22ab40d5ee0a8a4086f8fe089b5
deleted: sha256:6387e85cc68af66779705331ee67fb2e78dbbd34f48d56a8cda8f9f4ea5ea96c
untagged: lvmmt-tonghop-table-service:latest
deleted: sha256:cef9e15ce8fce83c3584e29f717b1e8381c22649641a25c46ebd01cf40d28e4f
deleted: sha256:53a24461d24c3854920a1f2ffe4ae8235c98936e070e573a5afbf9ff4b44a9cd
deleted: sha256:f5bfda2e8e60fceb513e1fd8f6416298cd16e252da56222e7946cf0f3c9629de
untagged: lvmmt-tonghop-discovery-server:latest
deleted: sha256:34845c85ded0641d51b8fca34237a1880dcb83ad2863bf5e967ec9d2c5984ddc
deleted: sha256:8b0c28af7f809e62107e9aff4dcc1612a5ef832920bf997b6063d6be062dbf91
deleted: sha256:3cef6fa92fa7fa02467cd71239392fd93378f28211714fee7ba0e0fc38b95c14
untagged: lvmmt-tonghop-shipping-service:latest
deleted: sha256:37d8582342359ff31900f8af075c1fdc0bf65e8d65deed0e36d994477d482f33
deleted: sha256:8553dceb2c65985dfd9da55d8e13d678fd41438014e65299a818d586892dad71
deleted: sha256:eb7861d95b8d08d09568c0411e5fc3e6f4a5d593112994b121d88991c5ddbaa6
untagged: apache/kafka:latest
deleted: sha256:9516fb7634bad307d17c33b589fde9023003b0cb761374f500002b980a3149b9
deleted: sha256:b5556544da1dccd04f03690107a233c37dbfd01d66e28ffdfc4fafba9b6e5039
deleted: sha256:c51ad240719673a9c274c85861b84d1c7af00c9d045620a745d4e5668b719576
untagged: lvmmt-tonghop-api-gateway:latest
deleted: sha256:22bc03bbb21c18621efe0008d65eed84023fa0db80bee66fbea7917a7e4ceec9
deleted: sha256:631949f7165a03b20ded0ea01a6286946d721d4074699137804c5b68fb836d21
deleted: sha256:fc7c2935b56881660595fa44f01611cf92c982450ebd620b7307535608424c3f
untagged: lvmmt-tonghop-auth-service:latest
deleted: sha256:fab6286aa5a12fd7cd35876bc2926b1a60a325179cd968f8ba37c157e1562ace
deleted: sha256:26c0cd9eef246b826c6818850ff6165567c2c0545c02f53ba83bf6959e807d23
deleted: sha256:6ce978f0b020546101152a4688a2d7416eb9a4078223d2fb92ca65fcb51e9058
untagged: lvmmt-tonghop-chatsocket-service:latest
deleted: sha256:3680847716577638735c671f7549dd15da6caac76b827ba58a149fd6ae324fe5
deleted: sha256:a1ec07f3c2aafe48a072c758f01d09d5f74ad446c8094ff520d0838919b34938
deleted: sha256:0bacbfb9396f50624cf19b22ef09c45986d9d8b26d19c33ac7c9f830c425c035

Deleted build cache objects:
f5926wbmxv97uzqdplkljb8g3
i2gum5u0b9ebfaoodhqguzyvu
q5vlwak6cqyp2h04hnh2ipnhs
z0j96q0zbbdyltvs2l5vrnzzf
6ce72m92vgvj3y8l6jpby84rr
f8nhtvan7dvqdd7znmzhog8e5
fttrz4yul0akede2nj0e9s0g6
jdrte149ecinflk7jq29gf91i
ljlwkmot3p3cjobm3fwbywwyt
oovg5kwbo9uhj8ikvptcacr8k
89j09r31xwp9m7c48s46x5e00
9zrujsvfbxivts8mtcc08etb0
w4ugyhmkruhvrgpue2lydhdai
s5s0kq5ivyt4wapo6zblsjqwa
4v2pmbc21n6d80rtwkqko5fww
1j3gurs2uhjsj9qr3qxyy4fd7
2gzjvxvvjlbligyyn8w3esfz0
heln6w6fj8tgf8ryhyrf4w5fx
du9yaqxgtx4838p09a614fzzw
he22dma4zs0ewur06tkgsaynt
v33nueua5zjmoot3ve3tcaxb8
l7sowvlumc29llg7awm9c08sn
pic8lu6968pk2k9yz5qlsj4zc
16tq55c2hzswftwnlp3g2jfx4
rjwga9t53l6g11mr0fkvd5sat
1rp0gp50rg3p31x149bp8vcng
qq2m9etdf0o3w4s2o0v8z90ho

Total reclaimed space: 11.27GB
PS C:\Users\HP> wsl -l -v
  NAME              STATE           VERSION
* docker-desktop    Running         2
PS C:\Users\HP> wsl -d docker-desktop -e fstrim /
<3>WSL (547 - Relay) ERROR: CreateProcessCommon:798: execvpe(fstrim) failed: No such file or directory
PS C:\Users\HP> docker run --rm --privileged -v /:/host alpine fstrim -v /host
Unable to find image 'alpine:latest' locally
latest: Pulling from library/alpine
589002ba0eae: Pull complete
caa817ad3aea: Download complete
9e595aac14e0: Download complete
Digest: sha256:25109184c71bdad752c8312a8623239686a9a2071e8825f20acb8f2198c3f659
Status: Downloaded newer image for alpine:latest
fstrim: ioctl 0xc0185879 failed: Not a tty
PS C:\Users\HP> docker run --rm --privileged -it -v /:/host-root alpine fstrim -v /host-root
fstrim: ioctl 0xc0185879 failed: Not a tty
PS C:\Users\HP> docker run --rm -it -v /:/data alpine sh -c "dd if=/dev/zero of=/data/zerofile bs=1M; rm /data/zerofile"
dd: error writing '/data/zerofile': No space left on device
3908+0 records in
3907+0 records out
4097228800 bytes (3.8GB) copied, 2.652540 seconds, 1.4GB/s
<Tắt docker desktop>

PS C:\Users\HP> wsl --shutdown
PS C:\Users\HP> diskpart
DISKPART> select vdisk file="D:\DockerDesktop\DockerDesktopWSL\disk\docker_data.vhdx"
DISKPART> attach vdisk readonly

  100 percent completed

DiskPart successfully attached the virtual disk file.

DISKPART> compact vdisk

  100 percent completed

DiskPart successfully compacted the virtual disk file.

DISKPART> detach vdisk

DiskPart successfully detached the virtual disk file.

DISKPART> exit

PS C:\Users\HP>
```
