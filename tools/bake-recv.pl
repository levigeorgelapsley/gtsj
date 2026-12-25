# Saves what tools/bake-map.html sends (it can't write to disk itself): perl tools/bake-recv.pl OUTDIR [8301]
# Listens on this PC only, and writes nothing but plain file names into OUTDIR. Stops at the file called "done".
use strict; use IO::Socket::INET; my ($dir, $port) = @ARGV; die "OUTDIR?" unless $dir && -d $dir;
my $s = IO::Socket::INET->new(LocalAddr => '127.0.0.1', LocalPort => $port || 8301, Listen => 16, ReuseAddr => 1) or die $!; $| = 1;
while (my $c = $s->accept) { binmode $c; my ($l, $n) = (scalar <$c>, 0);
  while (my $h = <$c>) { last if $h =~ /^\r?\n$/; $n = $1 if $h =~ /^content-length:\s*(\d+)/i }
  my ($name) = ($l || '') =~ m{^POST /([A-Za-z0-9][\w.-]*) }; my $b = '';
  if ($name) { while (length $b < $n) { read($c, $b, $n - length $b, length $b) or last } }
  if ($name && length $b == $n) { open my $f, '>:raw', "$dir/$name" or die $!; print $f $b; close $f; print "$name $n\n" }
  print $c "HTTP/1.1 " . ($name ? 200 : 400) . " OK\r\nAccess-Control-Allow-Origin: *\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"; close $c; last if ($name || '') eq 'done' }
