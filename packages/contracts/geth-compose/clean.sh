docker ps -a | grep "geth-compose" | awk '{print $1}' | xargs docker stop
docker ps -a | grep "geth-compose" | awk '{print $1}' | xargs docker remove

rm -rf data
