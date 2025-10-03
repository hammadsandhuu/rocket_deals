docker run --rm \
  --network host \
  -e MC_HOST_local="http://admin:adminpassword@localhost:9000" \
  minio/mc mb local/post-images

docker run --rm \
  --network host \
  -e MC_HOST_local="http://admin:adminpassword@localhost:9000" \
  minio/mc policy set download local/post-images
