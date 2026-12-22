# runq.sh file nproc script
xargs -P $2 -L 1 node $3 < $1
