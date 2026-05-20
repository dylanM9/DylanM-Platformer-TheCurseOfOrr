class Platformer extends Phaser.Scene {
    constructor() {
        super("platformerScene");
    }

    init() {
        // variables and settings
        this.MAX_SPEED = 150;
        this.ACCELERATION = 500;
        this.DRAG = 500;    // DRAG < ACCELERATION = icy slide
        this.physics.world.gravity.y = 1500;
        this.JUMP_VELOCITY = -400;
        this.PLAYER_SCORE = 0;
        this.KILL_FLOOR = 500;
        // where the player will go when respawned/killed
        this.playerSpawn = [20, game.config.height/2];
        this.playerWins = false;
        this.curExtraJumps = 2;
        this.extraJumps = 2;

        this.hasToggledRunSound = false;
    }

    create(time, delta) {

        // create coins text
        this.gameText = this.add.text(game.config.width / 2, 15, "score: "+this.PLAYER_SCORE, { font: '28px Courier', fill: '#ffffff' });
        //this.gameText.setOrigin(0.5);

        this.winText = this.add.text(-1000, -1000, "\n\nYou Win!\nPress R to restart :)", { font: '28px Courier', fill: '#ffffff' });


        // Create a new tilemap game object which uses 16x16 pixel tiles, and is
        // 30 tiles wide and 15 tiles tall.
        this.map = this.add.tilemap("platformer-level-1", 16, 16, 30, 15);

        // Add a tileset to the map
        // First parameter: name we gave the tileset in Tiled
        // Second parameter: key for the tilesheet (from this.load.image in Load.js)
        this.tileset = this.map.addTilesetImage("tilemap_packed", "tilemap_tiles");

        const parallaxLayer = this.map.createLayer("parallax", this.tileset, 0, 0).setScrollFactor(0.25);

        // Layers
        // ground cosmetic stuff
        this.ground0 = this.map.createLayer("ground0", this.tileset, 0, 0);
        this.ground0.setScale(SCALE);
        // actual ground stuff
        this.ground1 = this.map.createLayer("ground1", this.tileset, 0, 0);
        this.ground1.setScale(SCALE);

        
        // Make collidable bits collidable
        this.ground1.setCollisionByProperty({ collides: true });


        // CHECKPOINTS //
        // instantiate checkpoint list
        this.checkpoints = this.map.createFromObjects("objects", {
            name: "checkpoint",
            key: "curseOfOrr_spritesheet",
            frame:52,
        });
        // convert checkopoints into arcade objects
        this.physics.world.enable(this.checkpoints, Phaser.Physics.Arcade.STATIC_BODY);
        // create group of checkpoints
        this.checkpointGroup = this.add.group(this.checkpoints);


        // BONES //
        // instantiate bone list
        this.bones = this.map.createFromObjects("objects", {
            name: "bone",
            key: "curseOfOrr_spritesheet",
            frame:143,
        });
        // convert bones into arcade objects
        this.physics.world.enable(this.bones, Phaser.Physics.Arcade.STATIC_BODY);
        // create group of bones
        this.boneGroup = this.add.group(this.bones);


        // COINS //
        this.curCoinSprite = 189;
        this.curCoinUpdateTimer = 0.1;
        // instantiate coin list
        this.coins = this.map.createFromObjects("objects", {
            name: "coin",
            key: "curseOfOrr_spritesheet",
            frame:189,
        });
        // convert coins into arcade objects
        this.physics.world.enable(this.coins, Phaser.Physics.Arcade.STATIC_BODY);
        // create group of coins
        this.coinGroup = this.add.group(this.coins);

        // set up player avatar
        my.sprite.player = this.physics.add.sprite(this.playerSpawn[0], this.playerSpawn[1], "curseOfOrrSprites", "player.png").setScale(SCALE)
        //my.sprite.player.setCollideWorldBounds(true);

        // Enable collision handling
        this.physics.add.collider(my.sprite.player, this.ground1);

        // set up Phaser-key codes input
        this.aKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
        this.dKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);


        // debug key listener (assigned to P key 'cause it's far away from stuff)
        this.input.keyboard.on('keydown-P', () => {
            this.physics.world.drawDebug = this.physics.world.drawDebug ? false : true
            this.physics.world.debugGraphic.clear()
        }, this);
        // default the debug info to off
        this.physics.world.drawDebug = false;
        this.physics.world.debugGraphic.clear()



        // bone platform logic: this code is evil witchcraft, and I will not be discussing it further
        this.physics.add.overlap(my.sprite.player, this.boneGroup, (player, bone) => {                  
                //if(Phaser.Input.Keyboard.JustDown(this.spaceKey)) { // must press each time to jump
                if(this.spaceKey.isDown/*&& bone.canJumpTimer < 0*/) { // can hold down to jump
                    my.sprite.player.setVelocityY(this.JUMP_VELOCITY);
                    bone.setY(bone.y+0.6);
                }
                else if(player.y < bone.y)
                {
                        // freeze player velocity and set it's position to sit on platform
                        player.setVelocityY(0);
                        player.y = bone.y-16;
                        // move bone platform down
                        bone.setY(bone.y+0.2);      
                }
        });


        //checkpoint fx
        const checkpointFX = this.add.particles(0, 0, "curseOfOrr_spritesheet", {
            frame: [32,33,52,53],
            speedX: {min:-50, max: 50},
            speedY: {min:-50, max: 50},
            scale: {start: 1, end: 0.3},
            lifespan: 600,
            alpha: {start: 1, end: 0}
        });
        checkpointFX.stop();

        // checkpoint logic
        this.physics.add.overlap(my.sprite.player, this.checkpointGroup, (player, checkpoint) => {                  
            this.playerSpawn[0] = checkpoint.x;
            this.playerSpawn[1] = checkpoint.y;
            checkpoint.setTexture("curseOfOrr_spritesheet", 33);
            checkpointFX.startFollow(checkpoint, checkpoint.displayWidth/2-8, checkpoint.displayHeight/2-8, false);
            checkpointFX.start();
            setTimeout(() => { checkpointFX.stop(); }, 100);
            this.checkpointGroup.remove(checkpoint, false, false);
        });



        //booster fx
        const boosterFX = this.add.particles(0, 0, "curseOfOrr_spritesheet", {
            frame: [90,70,94,97],
            speedX: {min:-100, max: 100},
            speedY: {min:-100, max: 100},
            scale: {start: 1, end: 0.3},
            lifespan: 600,
            alpha: {start: 1, end: 0}
        });
        boosterFX.stop();

        // booster logic
        this.physics.add.overlap(my.sprite.player, this.ground1, (player, boost) => {
            let boosters = boost.properties?.boost == true; // set boost to be all boost tiles
            if(boosters)
            {
                player.setVelocityY(this.JUMP_VELOCITY * 2);
                boosterFX.startFollow(player, player.displayWidth/2-8, player.displayHeight/2-8, false);
                boosterFX.start();
                setTimeout(() => { boosterFX.stop(); }, 100);
            }
        });


        const doorFX = this.add.particles(0, 0, "curseOfOrr_spritesheet", {
            frame: [34,35,36,37],
            speedX: {min:-50, max: 50},
            speedY: {min:-50, max: 50},
            scale: {start: 0.5, end: 2},
            lifespan: 900,
            alpha: {start: 1, end: 0}
        });
        doorFX.stop();

        // exit door logic
        this.physics.add.overlap(my.sprite.player, this.ground1, (player, DORE) => {
            let doors = DORE.properties?.door == true; // set door to be all door tiles
            if(doors)
            {
                this.sound.play('playerWin');
                this.playerWins = true;
                // turns player invisible and fixes them in place
                player.visible = false;
                player.body.destroy(true);
                this.physics.add.existing(player, true); 
                // spawn in vfx
                doorFX.startFollow(player, player.displayWidth/2-8, player.displayHeight/2-8, false);
                doorFX.start();
                setTimeout(() => { doorFX.stop(); }, 100);
            }
        });


        //coin fx
        const coinFX = this.add.particles(0, 0, "curseOfOrr_spritesheet", {
            frame: [189, 190, 191, 192, 193, 194, 195, 196],
            // TODO: Try: add random: true
            scale: {start: 1, end: 0.3},
            // TODO: Try: maxAliveParticles: 8,
            lifespan: 350,
            // TODO: Try: gravityY: -400,
            alpha: {start: 1, end: 0}
        });
        coinFX.stop();

        this.physics.add.overlap(my.sprite.player, this.coinGroup, (player, coin) => {
            coin.destroy(); // delete coin
            this.PLAYER_SCORE += 1;
            coinFX.startFollow(coin, coin.displayWidth/2-8, coin.displayHeight/2-8, false);
            coinFX.start();
            setTimeout(() => { coinFX.stop(); }, 50);
        });



        this.walkParticles = this.add.particles(0, 0, "curseOfOrr_spritesheet", {
            frame: [70,71,72,73,74,75,76,77],
            speedX: {min:-10, max: 10},
            speedY: {min:-10, max: 10},
            scale: {start: 0.25, end: 0.05},
            lifespan: 300,
            alpha: {start: 1, end: 0}
        });
        this.walkParticles.stop();



        // event handling for restarting (R)
        let rKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
        rKey.on('down', (key, event) => {
            this.playerWins = false;
            // restart current scene
            this.scene.restart();
        });

        // game description/instructions
        document.getElementById('description').innerHTML = '<h2>The Curse of Orr!</h2><br>Dare ye to delve into the ancient depths of the dungeons of the mighty litch, Orr???<br>A/D: move left/right <br>SPACE: jump <br>R: restart';

        // camera code
        this.cameras.main.setBounds(0, 0, this.map.widthInPixels*2, this.map.heightInPixels);
        this.cameras.main.startFollow(my.sprite.player, true, 0.1, 0.1); // (target, [,roundPixels][,lerpX][,lerpY])
        this.cameras.main.setDeadzone(100, 100); // (x, y)
        this.cameras.main.setZoom(this.SCALE);

        this.runSound = this.sound.add('playerRun');
    }

    update(time, delta) {
        let dTime = delta/1000;


        if(this.playerWins)
        {
            this.winText.x = this.cameras.x;
            this.winText.y = this.cameras.y + 500;
        }



        this.gameText.setText("score: " + this.PLAYER_SCORE);
        this.gameText.x = this.cameras.x;
        
        if(my.sprite.player.y > this.KILL_FLOOR) 
        {
            // reset velocity (prevents clipping), and put back at start
            my.sprite.player.setVelocity(0); 
            my.sprite.player.setPosition(this.playerSpawn[0], this.playerSpawn[1]);
        }

        // coin animation logic
        /* funnily enough, the coin logic is all fucked up,
        and the coins just sort of flash randomly instead of
        making a pattern, but I kinda like it, so it stays :) */
        let children = this.coinGroup.getChildren();
        // for every coin,
        this.coinGroup.children.iterate((coin) =>
        {
            let isLast = children.indexOf(coin) === children.length - 1;
            if (coin && this.curCoinUpdateTimer <= 0)
            {
                if(this.curCoinSprite == 196) { this.curCoinSprite = 189; } else { this.curCoinSprite+=1;}
                coin.setTexture("curseOfOrr_spritesheet", this.curCoinSprite);
                if(isLast) { this.curCoinUpdateTimer = 0.1; }
            }
        });
        this.curCoinUpdateTimer -= dTime;


        // set up a move vector that determines if the player moves (mind blowing, I know)
        let moveVector = 0;
        if(this.aKey.isDown) { moveVector -= 1; }
        if(this.dKey.isDown) { moveVector += 1; }
        // this prevents player from running left when both keys are held down


        if(moveVector != 0 && my.sprite.player.body.blocked.down && !this.hasToggledRunSound)
        { 
            this.runSound.play();
            this.runSound.loop = true;
            this.hasToggledRunSound = true;
        }
        else if(this.hasToggledRunSound)
        {
            this.runSound.stop();
            this.hasToggledRunSound = false;

        }

        // if player is only holding left
        if(moveVector < 0) {
            this.walkParticles.startFollow(my.sprite.player, my.sprite.player.displayWidth/2-10, my.sprite.player.displayHeight/2, false);
            this.walkParticles.start();

            // if speed is less than going full left, add negative acceleration
            if(my.sprite.player.body.velocity.x > -this.MAX_SPEED) { my.sprite.player.setAccelerationX(-this.ACCELERATION); }
            // otherwise, kneecap acceleration
            else { my.sprite.player.setAccelerationX(0); }
            
            my.sprite.player.resetFlip();
        } 
        // if player is only holding right
        else if(moveVector > 0) {
            this.walkParticles.startFollow(my.sprite.player, my.sprite.player.displayWidth/2-10, my.sprite.player.displayHeight/2, false);
            this.walkParticles.start();
            
            // if speed is less than going full right, add acceleration
            if(my.sprite.player.body.velocity.x < this.MAX_SPEED) { my.sprite.player.setAccelerationX(this.ACCELERATION); }
            // otherwise, kneecap acceleration
            else { my.sprite.player.setAccelerationX(0); }
            
            my.sprite.player.setFlip(true, false);
        }
        // otherwise, stop the player
        else {
            my.sprite.player.setAccelerationX(0);            
            my.sprite.player.setDrag(this.DRAG);
            this.walkParticles.stop();
        }

        if(my.sprite.player.body.blocked.down && Phaser.Input.Keyboard.JustDown(this.spaceKey)) { // must press each time to jump
        //if(my.sprite.player.body.blocked.down && cursors.up.isDown) { // can hold down to jump
            my.sprite.player.setVelocityY(this.JUMP_VELOCITY);
        }
        if (!my.sprite.player.body.blocked.down && this.curExtraJumps > 0 && Phaser.Input.Keyboard.JustDown(this.spaceKey))
        {
            my.sprite.player.setVelocityY(this.JUMP_VELOCITY);
            //my.sprite.player.setVelocityY(this.JUMP_VELOCITY/2);
            //my.sprite.player.setVelocityX(moveVector*this.JUMP_VELOCITY*-0.75);
            this.curExtraJumps -= 1;
        }

        if(my.sprite.player.body.blocked.down) { this.curExtraJumps = this.extraJumps; }
    }
}